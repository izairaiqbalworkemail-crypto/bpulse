import { NextResponse } from "next/server";

import {
  extractClientIp,
  readSessionFromRequest,
  studioNotFound,
} from "@/lib/security/studio-auth";
import { recordAuditEvent } from "@/lib/security/audit-log";
import {
  getReplyTarget,
  markSubmissionReplied,
} from "@/lib/admin/submissions";
import { publishReply, setReplyDelivery } from "@/lib/admin/replies";
import { sendAdminReplyEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Publish a client-facing reply, then email it.
 *
 * Order matters: the row is written before the send, so a Resend outage cannot
 * remove what the client is allowed to read. A failed send is reported as
 * `delivery: "failed"` with HTTP 200, because the publication did succeed and
 * the staff UI offers a retry.
 */
export async function POST(request: Request) {
  const session = readSessionFromRequest(request);
  const ip = extractClientIp(request.headers);
  if (!session) {
    return studioNotFound();
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body." }, { status: 400 });
  }

  const submissionId = typeof body.submissionId === "string" ? body.submissionId : null;
  const replyId =
    typeof body.replyId === "string" && UUID.test(body.replyId) ? body.replyId : null;
  const to = typeof body.to === "string" ? body.to.trim().toLowerCase() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!to || !subject || !message) {
    return NextResponse.json(
      { ok: false, error: "to, subject, and message are required." },
      { status: 400 },
    );
  }

  if (message.length < 10) {
    return NextResponse.json({ ok: false, error: "Message is too short." }, { status: 400 });
  }

  const target = submissionId ? await getReplyTarget(submissionId) : null;
  if (submissionId && !target) {
    return NextResponse.json({ ok: false, error: "Submission not found." }, { status: 404 });
  }
  if (target) {
    if (!target.email) {
      return NextResponse.json({ ok: false, error: "Submission has no email." }, { status: 400 });
    }
    if (target.email.toLowerCase() !== to) {
      return NextResponse.json(
        { ok: false, error: "Email does not match submission." },
        { status: 400 },
      );
    }
  }

  // A reply without a submission is an operations email (e.g. report follow-up).
  // It is not client-published, so it keeps the old send-only behaviour.
  if (!target) {
    try {
      await sendAdminReplyEmail({ to, subject, body: message, fromActor: session.email });
    } catch (error) {
      return NextResponse.json(
        { ok: false, error: error instanceof Error ? error.message : "Reply send failed." },
        { status: 500 },
      );
    }
    await recordAuditEvent({
      actor: session.email,
      action: "admin.reply.send",
      target: to,
      ip,
      metadata: { to, subject },
    });
    return NextResponse.json({ ok: true, delivery: "sent" });
  }

  // Without a workspace identity there is nowhere for the client to read it.
  const clientId = target.clientId;
  if (!clientId) {
    return NextResponse.json(
      { ok: false, error: "This enquiry has no workspace identity." },
      { status: 422 },
    );
  }

  const published = await publishReply({
    id: replyId ?? undefined,
    submissionId: target.id,
    clientId,
    author: session.email,
    subject,
    body: message,
  });
  if (!published) {
    return NextResponse.json(
      { ok: false, error: "The reply could not be published. Try again shortly." },
      { status: 503 },
    );
  }

  // Same idempotency key and already delivered: nothing to publish or resend.
  if (published.state === "existing" && published.reply.delivery === "sent") {
    return NextResponse.json({ ok: true, delivery: "sent", duplicate: true });
  }

  let delivery: "sent" | "failed" = "sent";
  try {
    await sendAdminReplyEmail({
      to,
      subject,
      body: message,
      fromActor: session.email,
    });
  } catch (error) {
    delivery = "failed";
    console.error("[admin-reply] delivery failed after publish", {
      message: error instanceof Error ? error.message : "unknown",
    });
  }
  await setReplyDelivery(published.reply.id, delivery);

  await markSubmissionReplied(target.id);

  // The client already has the reply at this point, so a logging outage must
  // not tell staff the write was blocked. Record it and report the truth.
  let audited = true;
  try {
    await recordAuditEvent({
      actor: session.email,
      action: "admin.reply.publish",
      target: target.id,
      ip,
      metadata: { to, subject, replyId: published.reply.id, delivery },
    });
  } catch {
    audited = false;
    console.error("[admin-reply] audit write failed after publish");
  }

  return NextResponse.json({
    ok: delivery === "sent",
    delivery,
    duplicate: published.state === "existing",
    audited,
    replyId: published.reply.id,
  });
}
