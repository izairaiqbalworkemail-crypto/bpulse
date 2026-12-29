import { brand } from "@/config/brand";
import { Resend } from "resend";

import { getDb } from "@/lib/db";
import { transactionalMail } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { noteEmailOutcome } from "@/lib/ops/email-status";

import { emailAction, emailFrame, escapeHtml, signInContent } from "./email-template";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

const LABELS: Record<string, string> = {
  type: "Intake type",
  with: "Direct line to",
  name: "Name",
  email: "Email",
  budget: "Budget",
  timeline: "Timeline",
  situation: "Situation",
  build: "Project description",
  stack: "Stack",
  access: "Access",
  whatItIs: "What is the product",
  currentState: "Current state",
  whatsBlocking: "What's blocking it",
  codeLocation: "Repo / code location",
  stage: "Stage",
  state: "Project stage",
  referral: "Enquiry context",
  origin: "Source IDs",
  goal: "Project goal",
  recommended: "Suggested engagement",
  recommendedPrice: "Published price",
  spec: "Spec",
  progress: "Progress",
  mode: "Door",
  idea: "Idea",
  detail: "Detail",
  link: "Link",
  source: "How they found bpulse",
  workspaceConsent: "Workspace requested",
  clientId: "Session ref",
  shipWound: "When they try to ship",
  product: "What they're building",
  whoBuilt: "Who built it",
  deadline: "Deadline",
  whoSits: "Who sits",
  whatTheyHold: "What they hold",
  whatBreaks: "What breaks",
  readUrl: "Read",
};

const SKIP_FIELDS = new Set(["website", "requestId", "__delivery"]);

function fieldRows(payload: Record<string, unknown>): string {
  return Object.entries(payload)
    .filter(([key, value]) => !SKIP_FIELDS.has(key) && value !== undefined && value !== "")
    .map(([key, value]) => {
      const label = Object.hasOwn(LABELS,key) ? LABELS[key] : key;
      const text = typeof value === "string" ? value : JSON.stringify(value);
      return `<tr><td style="padding:6px 12px 6px 0;color:#5a5a5a;vertical-align:top;width:32%;overflow-wrap:anywhere;font-size:13px;">${escapeHtml(
        label
      )}</td><td style="padding:6px 0;font-size:14px;">${escapeHtml(text)}</td></tr>`;
    })
    .join("\n");
}

export type SubmissionEmailInput = {
  type: string;
  payload: Record<string, unknown>;
  email?: string;
  requestId: string;
  link?: string;
};

type Delivery = {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text?: string;
  preview?: string;
  section?: string;
};

/**
 * Retry a send that reports `{ error }`, up to `attempts` times.
 *
 * Transient failures (rate limit, a timeout, a 5xx) are retried with a short
 * backoff. A rejected recipient or an unverified sending domain fails the same
 * way every time, so it is thrown immediately instead of burning every attempt
 * on a permanent answer.
 */
const TRANSIENT = /rate limit|timed? out|timeout|temporar|unavailable|internal|\b429\b|\b5\d\d\b/i;

type SendResult = { error?: { message: string } | null };

export async function sendWithRetry(
  send: () => Promise<SendResult>,
  options: { attempts?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<void> {
  const attempts = options.attempts ?? 3;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let last: Error | null = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const { error } = await send();
    if (!error) return;
    last = new Error(`Resend send failed: ${error.message}`);
    if (!TRANSIENT.test(error.message) || attempt === attempts - 1) throw last;
    await sleep(400 * 2 ** attempt);
  }
  throw last ?? new Error("Email send failed");
}

async function deliver(input: Delivery): Promise<void> {
  if (!resend) throw new Error("Email is not configured.");
  try {
    const { preview, section, ...envelope } = input;
    const message = { ...envelope, html: emailFrame(input.html, { section, preview: preview || input.subject }) };
    const idempotencyKey = crypto.randomUUID();
    let providerId = "";
    await sendWithRetry(async () => {
      const result = await resend.emails.send(message, { idempotencyKey });
      if (result.data) providerId = result.data.id;
      return result;
    });
    if (!providerId) throw new Error("Missing send acknowledgement");
    try {
      await getDb().insert(transactionalMail).values({providerId}).onConflictDoNothing();
    } catch { console.error("[email] could not record provider reference"); }
  } catch (error) {
    await noteEmailOutcome("failed", error instanceof Error ? error.message : "unknown");
    throw error;
  }
  await noteEmailOutcome("accepted");
}

function workspaceButton(link?: string) {
  return link ? `${emailAction(link, "Open your workspace")}
    <p>This single-use link expires in 15 minutes. If you did not request it, ignore this email.</p>` : "";
}

export async function sendWorkspaceLink(email: string, link: string) {
  await deliver({
    from: env.RESEND_FROM, to:email, subject:"Open your Breakthrough Pulse workspace",
    ...signInContent(link, "workspace"),
  });
}

export type SubmissionDelivery = {
  studio: boolean;
  visitor: boolean;
};

export async function sendSubmissionEmail(
  input: SubmissionEmailInput,
): Promise<SubmissionDelivery> {
  if (!resend) {
    // Never log the payload: it holds names, emails and project detail.
    console.warn(
      "[email] RESEND_API_KEY not set — submission saved but not emailed",
      { type: input.type, fields: Object.keys(input.payload).length }
    );
    return { studio: false, visitor: false };
  }

  const subject = `New ${input.type} intake${input.email ? ` — ${input.email}` : ""}`;

  const html = `
    <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
      <p style="font-size:13px;color:#5a5a5a;margin:0 0 12px;">Request ${escapeHtml(
        input.requestId
      )}</p>
      <table style="border-collapse:collapse;width:100%;table-layout:fixed;">
        ${fieldRows(input.payload)}
      </table>
    </div>
  `;

  let studio = false;
  let visitor = false;
  let studioError: unknown = null;

  try {
    await deliver({
      from: env.RESEND_FROM,
      to: env.FOUNDER_EMAIL,
      replyTo: input.email || undefined,
      subject,
      html,
    });
    studio = true;
  } catch (error) {
    studioError = error;
  }

  if (input.email) {
    try {
      await deliver({
        from: env.RESEND_FROM,
        to: input.email,
        replyTo: env.FOUNDER_EMAIL,
        subject: "We have your enquiry · Breakthrough Pulse",
        section: "Enquiry",
        preview: "Our team will review your enquiry within one business day.",
        html: `
          <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
            <h1 class="heading" style="font-size:30px;line-height:1.18;letter-spacing:-1px;margin:0 0 14px">Your enquiry is with the studio<span style="color:#f46142">.</span></h1>
            <p style="font-size:14px;line-height:1.5;">We’ll review your enquiry within one business day and reply here.${input.link ? " You can follow the conversation in your workspace." : ""}</p>
            ${workspaceButton(input.link)}
            <p style="font-size:13px;color:#5a5a5a;">Reference ${escapeHtml(input.requestId)}</p>
            <p style="font-size:13px;color:#5a5a5a;">If you need to add something, reply to this email or write to ${escapeHtml(env.FOUNDER_EMAIL)}.</p>
          </div>
        `,
        text: `Your enquiry is with the studio.\n\nA person reads it within one business day.\n\nReference ${input.requestId}\n\n${input.link ? "Open your workspace within 15 minutes: "+input.link+"\n\n" : ""}If you need to add something, reply to this email or write to ${env.FOUNDER_EMAIL}.`,
      });
      visitor = true;
    } catch {
      console.error("[email] visitor confirmation failed");
    }
  }

  if (!studio && !visitor) {
    throw studioError instanceof Error
      ? studioError
      : new Error("Email send failed");
  }

  return { studio, visitor };
}

async function attempt(input: Delivery) {
  try { await deliver(input); return true; }
  catch { return false; }
}

export async function sendReadEmails(input: {
  visitorEmail: string;
  requestId: string;
  link?: string;
  readUrl: string;
  title: string;
  payload: Record<string, unknown>;
  source?: "read" | "check-intake";
}): Promise<SubmissionDelivery> {
  if (!resend) {
    throw new Error("Email is not configured.");
  }

  const visitor = await attempt({
    from: env.RESEND_FROM,
    to: input.visitorEmail,
    subject: `Your preliminary read from bpulse · ${input.title.replace(/[\r\n]/g," ")}`,
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p style="font-size:18px;line-height:1.4;">Your project assessment is ready.</p>
        ${workspaceButton(input.link)}
        ${emailAction(input.readUrl, "Read your assessment")}
        <p style="font-size:14px;color:#5a5a5a;">A person replies within one business day. We will not follow up twice. This is not a diagnosis of code we have not seen.</p>
      </div>
    `,
  });

  const kind = input.source === "read" ? "Read" : "Check intake";
  const studio = await attempt({
    from: env.RESEND_FROM,
    to: env.FOUNDER_EMAIL,
    replyTo: input.visitorEmail,
    subject: `${kind} · read filed · ${input.visitorEmail}`,
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p>Read: <a href="${escapeHtml(input.readUrl)}">${escapeHtml(input.readUrl)}</a></p>
        <p style="font-size:13px;color:#5a5a5a;">Request ${escapeHtml(input.requestId)}</p>
        <table style="border-collapse:collapse;width:100%;table-layout:fixed;">
          ${fieldRows(input.payload)}
        </table>
      </div>
    `,
  });
  return {visitor,studio};
}

export async function sendMatchEmails(input: {
  visitorEmail: string;
  token: string;
  matchUrl: string;
  brief: string;
  requestId: string;
  link?: string;
}): Promise<SubmissionDelivery> {
  if (!resend) {
    throw new Error("Email is not configured.");
  }

  const brief = escapeHtml(input.brief.slice(0, 600));

  const visitor = await attempt({
    from: env.RESEND_FROM,
    to: input.visitorEmail,
    subject: `Your match read from bpulse`,
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p style="font-size:18px;line-height:1.4;">Your project match is ready.</p>
        ${workspaceButton(input.link)}
        ${emailAction(input.matchUrl, "See your match")}
        <p style="font-size:14px;color:#5a5a5a;">Matched against real engagements, not a model and not a score. A person replies within one business day.</p>
      </div>
    `,
  });

  const studio = await attempt({
    from: env.RESEND_FROM,
    to: env.FOUNDER_EMAIL,
    replyTo: input.visitorEmail,
    subject: `Match read requested — ${input.visitorEmail}`,
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p>Match: <a href="${escapeHtml(input.matchUrl)}">${escapeHtml(input.matchUrl)}</a></p>
        <p style="font-size:13px;color:#5a5a5a;">Request ${escapeHtml(input.requestId)}</p>
        <table style="border-collapse:collapse;width:100%;table-layout:fixed;">
          <tr>
            <td style="padding:6px 12px 6px 0;color:#5a5a5a;vertical-align:top;white-space:nowrap;font-size:13px;">What they described</td>
            <td style="padding:6px 0;font-size:14px;">${brief}</td>
          </tr>
        </table>
      </div>
    `,
  });
  return {visitor,studio};
}

export async function sendStudioMagicLinkEmail(input: {
  email: string;
  link: string;
}): Promise<void> {
  if (!resend) {
    throw new Error("Email is not configured.");
  }

  await deliver({
    from: env.RESEND_FROM,
    to: input.email,
    subject: "bpulse studio sign in",
    ...signInContent(input.link, "studio"),
  });
}

export async function sendAdminReplyEmail(input: {
  to: string;
  subject: string;
  body: string;
  fromActor: string;
}): Promise<void> {
  if (!resend) {
    throw new Error("Email is not configured.");
  }

  const bodyHtml = escapeHtml(input.body).replace(/\n/g, "<br />");
  await deliver({
    from: env.RESEND_FROM,
    to: input.to,
    replyTo: env.FOUNDER_EMAIL,
    section: "Studio reply",
    subject: input.subject,
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p style="font-size:16px;line-height:1.5;">${bodyHtml}</p>
        <p style="margin-top:18px;font-size:13px;color:#5a5a5a;">Sent by ${escapeHtml(input.fromActor)} from the bpulse operations desk.</p>
      </div>
    `,
    text: `${input.body}\n\nSent by ${input.fromActor} from the bpulse operations desk.`,
  });
}

/**
 * Tell the studio that a client sent a message. The body is deliberately not
 * included: the email points at the desk, where the message is read in context.
 */
export async function sendClientMessageNotification(input: {
  to: string;
  reference: string;
  clientEmail: string;
  requestType: string;
  adminUrl: string;
}): Promise<void> {
  if (!resend) {
    throw new Error("Email is not configured.");
  }

  await deliver({
    from: env.RESEND_FROM,
    to: input.to,
    section: "Studio inbox",
    subject: `New client message · ${input.reference}`,
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p style="font-size:16px;line-height:1.5;"><strong>${escapeHtml(input.clientEmail)}</strong> sent a new message on ${escapeHtml(
          input.requestType,
        )} (${escapeHtml(input.reference)}).</p>
        ${emailAction(input.adminUrl, "Read and reply in the studio")}
        <p style="margin-top:18px;font-size:13px;color:#5a5a5a;">The message is in the client workspace. Message bodies are not included in this email.</p>
      </div>
    `,
    text: `${input.clientEmail} sent a new message on ${input.requestType} (${input.reference}). Open the studio desk: ${input.adminUrl}`,
  });
}

/**
 * A notification email for the client notification centre. The body is the
 * short summary the client sees in the app, never a private message body.
 */
export async function sendNotificationEmail(input: {
  to: string;
  subject: string;
  body: string;
  href?: string;
}): Promise<void> {
  if (!resend) throw new Error("Email is not configured.");
  const origin = new URL(brand.url).origin;
  const url = input.href?.startsWith("/workspace") || input.href?.startsWith(origin+"/admin/") ? new URL(input.href, origin) : null;
  const link = url?.origin === origin ? url.href : null;
  const action = url?.pathname.startsWith("/admin/") ? "Open the studio" : "Open your workspace";
  await deliver({
    from: env.RESEND_FROM,
    to: input.to,
    section: "Updates",
    subject: input.subject,
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p style="font-size:16px;line-height:1.5;">${escapeHtml(input.body)}</p>
        ${link ? emailAction(link, action) : ""}

      </div>
    `,
    text: link ? `${input.body}\n\n${action}: ${link}` : input.body,
  });
}
