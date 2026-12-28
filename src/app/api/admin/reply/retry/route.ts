import { NextResponse } from "next/server";

import {
  extractClientIp,
  readSessionFromRequest,
  studioNotFound,
} from "@/lib/security/studio-auth";
import { recordAuditEvent } from "@/lib/security/audit-log";
import { getReplyTarget } from "@/lib/admin/submissions";
import { getReplyById, setReplyDelivery } from "@/lib/admin/replies";
import { sendAdminReplyEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Re-send an already published reply. The body is never re-entered, so a retry
 * cannot publish different text than the client was promised.
 */
export async function POST(request: Request) {
  const session = readSessionFromRequest(request);
  const ip = extractClientIp(request.headers);
  if (!session) return studioNotFound();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body." }, { status: 400 });
  }

  const replyId = typeof body.replyId === "string" && UUID.test(body.replyId) ? body.replyId : null;
  if (!replyId) {
    return NextResponse.json({ ok: false, error: "replyId is required." }, { status: 400 });
  }

  const reply = await getReplyById(replyId);
  if (!reply) {
    return NextResponse.json({ ok: false, error: "Reply not found." }, { status: 404 });
  }
  if (reply.delivery === "sent") {
    return NextResponse.json({ ok: true, delivery: "sent", duplicate: true });
  }

  const target = await getReplyTarget(reply.submissionId);
  if (!target?.email) {
    return NextResponse.json(
      { ok: false, error: "The enquiry has no deliverable address." },
      { status: 422 },
    );
  }

  let delivery: "sent" | "failed" = "sent";
  try {
    await sendAdminReplyEmail({
      to: target.email,
      subject: reply.subject ?? `bpulse · ${reply.id.slice(0, 8)}`,
      body: reply.body,
      fromActor: session.email,
    });
  } catch (error) {
    delivery = "failed";
    console.error("[admin-reply] retry delivery failed", {
      message: error instanceof Error ? error.message : "unknown",
    });
  }
  await setReplyDelivery(reply.id, delivery);

  try {
    await recordAuditEvent({
      actor: session.email,
      action: "admin.reply.retry",
      target: reply.submissionId,
      ip,
      metadata: { replyId: reply.id, delivery },
    });
  } catch {
    console.error("[admin-reply] retry audit write failed");
  }

  return NextResponse.json({ ok: delivery === "sent", delivery });
}
