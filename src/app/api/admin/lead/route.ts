import { NextResponse } from "next/server";

import { getLead, parseLeadPatch, updateLead } from "@/lib/admin/lead";
import { recordAuditEvent } from "@/lib/security/audit-log";
import {
  extractClientIp,
  readSessionFromRequest,
  studioNotFound,
} from "@/lib/security/studio-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Internal lead management for one enquiry.
 *
 * Studio session required. The submission id must be a real UUID, the patch is
 * validated field by field, and every write is audited. A failed audit blocks
 * the write rather than leaving an unattributed change.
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

  const id = typeof body.id === "string" ? body.id : "";
  if (!UUID.test(id)) {
    return NextResponse.json({ ok: false, error: "Missing or invalid id." }, { status: 400 });
  }

  const parsed = parseLeadPatch(body);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  let ok = false;
  try {
    ok = await updateLead(id, parsed.patch, session.email);
  } catch (error) {
    // A lead update must never fail the visitor's request, and a missing
    // submission is the one expected failure.
    console.error("[admin-lead] write failed", {
      message: error instanceof Error ? error.message : "unknown",
    });
    return NextResponse.json({ ok: false, error: "The lead could not be saved." }, { status: 500 });
  }

  if (!ok) {
    return NextResponse.json({ ok: false, error: "Enquiry not found." }, { status: 404 });
  }

  try {
    await recordAuditEvent({
      actor: session.email,
      action: "admin.lead.write",
      target: id,
      ip: extractClientIp(request.headers),
      metadata: { fields: Object.keys(parsed.patch) },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Audit logging failed. Request blocked until logging is restored." },
      { status: 500 },
    );
  }

  const lead = await getLead(id);
  return NextResponse.json({ ok: true, lead });
}

export async function GET(request: Request) {
  const session = readSessionFromRequest(request);
  if (!session) return studioNotFound();

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) {
    return NextResponse.json({ ok: false, error: "Missing or invalid id." }, { status: 400 });
  }

  const lead = await getLead(id);
  if (!lead) {
    return NextResponse.json({ ok: false, error: "No lead record." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, lead });
}