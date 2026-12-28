import { NextResponse } from "next/server";

import { getDb } from "@/lib/db";
import { projectDocuments } from "@/lib/db/schema";
import { recordAuditEvent } from "@/lib/security/audit-log";
import { extractClientIp, readSessionFromRequest, studioNotFound } from "@/lib/security/studio-auth";
import { DOCUMENT_LIMITS, documentKey, extensionOf, putObject } from "@/lib/platform/storage";
import { getEngagementForStaff } from "@/lib/platform/access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Staff upload of a client document.
 *
 * The file is written to private storage and recorded as `quarantined`. It
 * becomes readable by the client only when a staff member explicitly clears it,
 * so an upload that was never reviewed is never exposed.
 */
export async function POST(request: Request) {
  const session = readSessionFromRequest(request);
  if (!session) return studioNotFound();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Expected a file upload." }, { status: 400 });
  }

  const engagementId = form.get("engagementId");
  const deliverableId = form.get("deliverableId");
  const category = form.get("category");
  const file = form.get("file");

  if (typeof engagementId !== "string" || !UUID.test(engagementId)) {
    return NextResponse.json({ ok: false, error: "Choose a project." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ ok: false, error: "Choose a file to upload." }, { status: 400 });
  }
  if (file.size > DOCUMENT_LIMITS.maxBytes) {
    return NextResponse.json(
      { ok: false, error: "That file is larger than 25 MB." },
      { status: 413 },
    );
  }

  const extension = extensionOf(file.name);
  if (!DOCUMENT_LIMITS.allowedExtensions.has(extension)) {
    return NextResponse.json(
      { ok: false, error: "That file type is not accepted. Send a document, image, archive or video." },
      { status: 415 },
    );
  }

  const engagement = await getEngagementForStaff(engagementId);
  if (!engagement) return NextResponse.json({ ok: false, error: "Project not found." }, { status: 404 });

  let deliverable: string | null = null;
  if (typeof deliverableId === "string" && UUID.test(deliverableId)) deliverable = deliverableId;

  const safeCategory = typeof category === "string" && /^[a-z_]{2,20}$/.test(category) ? category : "general";
  const key = documentKey(engagementId, file.name);
  const bytes = Buffer.from(await file.arrayBuffer());
  const { checksum } = await putObject(key, bytes);

  const [row] = await getDb()
    .insert(projectDocuments)
    .values({
      engagementId,
      deliverableId: deliverable,
      name: file.name.slice(0, 200),
      category: safeCategory,
      storageKey: key,
      byteSize: bytes.byteLength,
      mimeType: file.type || "application/octet-stream",
      checksum,
      uploadedBy: session.email,
      status: "quarantined",
    })
    .returning({ id: projectDocuments.id });

  await recordAuditEvent({
    actor: session.email,
    action: "admin.document.upload",
    target: row?.id ?? engagementId,
    ip: extractClientIp(request.headers),
    metadata: { engagementId, byteSize: bytes.byteLength, extension },
  });

  return NextResponse.json({
    ok: true,
    id: row?.id,
    status: "quarantined",
    message: "Uploaded. Clear it for the client when you have checked it.",
  });
}
