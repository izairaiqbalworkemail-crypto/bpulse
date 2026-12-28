import { NextResponse } from "next/server";

import { and, eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { projectDocuments } from "@/lib/db/schema";
import { recordAuditEvent } from "@/lib/security/audit-log";
import { extractClientIp, readSessionFromRequest, studioNotFound } from "@/lib/security/studio-auth";
import { removeObject } from "@/lib/platform/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Staff decision on an uploaded document.
 *
 * `clear` makes it readable by the client. `revoke` removes it from the client
 * view and deletes the bytes. Both are audited.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = readSessionFromRequest(request);
  if (!session) return studioNotFound();

  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "Invalid document." }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body." }, { status: 400 });
  }

  const action = body.action;
  if (action !== "clear" && action !== "revoke") {
    return NextResponse.json({ ok: false, error: "Unknown action." }, { status: 400 });
  }

  const [document] = await getDb()
    .select()
    .from(projectDocuments)
    .where(eq(projectDocuments.id, id))
    .limit(1);
  if (!document) return NextResponse.json({ ok: false, error: "Document not found." }, { status: 404 });

  if (action === "clear") {
    await getDb()
      .update(projectDocuments)
      .set({ status: "available" })
      .where(eq(projectDocuments.id, id));
  } else {
    await getDb()
      .update(projectDocuments)
      .set({ status: "revoked", revokedAt: new Date() })
      .where(and(eq(projectDocuments.id, id), eq(projectDocuments.status, "available")));
    await removeObject(document.storageKey);
  }

  await recordAuditEvent({
    actor: session.email,
    action: `admin.document.${action}`,
    target: id,
    ip: extractClientIp(request.headers),
    metadata: { engagementId: document.engagementId },
  });

  return NextResponse.json({ ok: true, status: action === "clear" ? "available" : "revoked" });
}
