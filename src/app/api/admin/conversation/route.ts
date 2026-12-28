import { NextResponse } from "next/server";

import { markStaffRead, setConversationStatus } from "@/lib/admin/conversation";
import { recordAuditEvent } from "@/lib/security/audit-log";
import { extractClientIp, readSessionFromRequest, studioNotFound } from "@/lib/security/studio-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Staff conversation controls: mark read, resolve, reopen. Every action is
 * audited against the studio session, and the submission id is validated.
 */
export async function POST(request: Request) {
  const session = readSessionFromRequest(request);
  if (!session) return studioNotFound();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body." }, { status: 400 });
  }

  const submissionId =
    typeof body.submissionId === "string" && UUID.test(body.submissionId)
      ? body.submissionId
      : null;
  const action = body.action;
  if (!submissionId) {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  if (action === "read") {
    await markStaffRead(submissionId);
  } else if (action === "resolve" || action === "reopen") {
    const ok = await setConversationStatus(submissionId, action === "resolve" ? "resolved" : "open");
    if (!ok) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  } else {
    return NextResponse.json({ ok: false, error: "Unknown action." }, { status: 400 });
  }

  await recordAuditEvent({
    actor: session.email,
    action: `admin.conversation.${action as string}`,
    target: submissionId,
    ip: extractClientIp(request.headers),
    metadata: { submissionId },
  });

  return NextResponse.json({ ok: true });
}
