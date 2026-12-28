import { brand } from "@/config/brand";
import { Resend } from "resend";

import { getDb } from "@/lib/db";
import { transactionalMail } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { noteEmailOutcome } from "@/lib/ops/email-status";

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
      return `<tr><td style="padding:6px 12px 6px 0;color:#5a5a5a;vertical-align:top;white-space:nowrap;font-size:13px;">${escapeHtml(
        label
      )}</td><td style="padding:6px 0;font-size:14px;">${escapeHtml(text)}</td></tr>`;
    })
    .join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
    const idempotencyKey = crypto.randomUUID();
    let providerId = "";
    await sendWithRetry(async () => {
      const result = await resend.emails.send(input, { idempotencyKey });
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
  return link ? `<p><a href="${escapeHtml(link)}">Verify email and open your requests</a></p>
    <p>This single-use link expires in 15 minutes. If you did not request it, ignore this email.</p>` : "";
}

export async function sendWorkspaceLink(email: string, link: string) {
  await deliver({
    from: env.RESEND_FROM, to:email, subject:"Open your Breakthrough Pulse workspace",
    html: workspaceButton(link),
    text: "Verify email and open your requests within 15 minutes. Ignore this message if you did not request it.\n" + link,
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
      <table style="border-collapse:collapse;width:100%;">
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
        html: `
          <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
            <p style="font-size:18px;line-height:1.4;">Your enquiry is with the studio.</p>
            <p style="font-size:14px;line-height:1.5;">A person reads it within one business day and replies from this inbox. Nothing else is needed from you right now.</p>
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
        <p style="font-size:18px;line-height:1.4;">The written read of what you described is here:</p>
        ${workspaceButton(input.link)}
        <p><a href="${escapeHtml(input.readUrl)}">${escapeHtml(input.readUrl)}</a></p>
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
        <table style="border-collapse:collapse;width:100%;">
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
        <p style="font-size:18px;line-height:1.4;">The match for what you described is here:</p>
        ${workspaceButton(input.link)}
        <p><a href="${escapeHtml(input.matchUrl)}">${escapeHtml(input.matchUrl)}</a></p>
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
        <table style="border-collapse:collapse;width:100%;">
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

  const safeLink = escapeHtml(input.link);
  await deliver({
    from: env.RESEND_FROM,
    to: input.email,
    subject: "bpulse studio sign in",
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p style="font-size:17px;line-height:1.45;">Use this sign in link to access the studio.</p>
        <p><a href="${safeLink}">${safeLink}</a></p>
        <p style="font-size:13px;color:#5a5a5a;">This link expires in 10 minutes. If you did not request it, ignore this email.</p>
      </div>
    `,
    text: `Use this sign in link to access the studio:\n${input.link}\n\nThis link expires in 10 minutes.`,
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

  const link = escapeHtml(input.adminUrl);
  await deliver({
    from: env.RESEND_FROM,
    to: input.to,
    subject: `New client message · ${input.reference}`,
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p style="font-size:16px;line-height:1.5;"><strong>${escapeHtml(input.clientEmail)}</strong> sent a new message on ${escapeHtml(
          input.requestType,
        )} (${escapeHtml(input.reference)}).</p>
        <p style="margin-top:18px;"><a href="${link}">Open the studio desk to read and reply</a></p>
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
  const link = url?.origin === origin ? escapeHtml(url.href) : null;
  await deliver({
    from: env.RESEND_FROM,
    to: input.to,
    subject: input.subject,
    html: `
      <div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:560px;">
        <p style="font-size:16px;line-height:1.5;">${escapeHtml(input.body)}</p>
        ${link ? `<p style="margin-top:18px;"><a href="${link}">Open your workspace</a></p>` : ""}
        <p style="margin-top:18px;font-size:13px;color:#5a5a5a;">Breakthrough Pulse</p>
      </div>
    `,
    text: link ? `${input.body}\n\nOpen your workspace: ${url?.href}` : input.body,
  });
}
