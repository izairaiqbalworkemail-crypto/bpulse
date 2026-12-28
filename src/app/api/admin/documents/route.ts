import { and, eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { deliverables } from "@/lib/db/schema";
import { getEngagementForStaff, isUuid } from "@/lib/platform/access";
import { documentMime } from "@/lib/platform/document-content";
import { registerDocument } from "@/lib/platform/document-management";
import {
  documentUploadMiB,
  documentKey,
  putObject,
  removeObject,
} from "@/lib/platform/storage";
import { recordAuditEvent } from "@/lib/security/audit-log";
import {
  extractClientIp,
  readSessionFromRequest,
  studioNotFound,
} from "@/lib/security/studio-auth";
import { sameOrigin } from "@/lib/workspace/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categories = [
  "general",
  "deliverable",
  "design",
  "document",
  "source",
  "handover",
];
const fail = (error: string, status = 400) =>
  Response.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  const session = readSessionFromRequest(request);
  if (!session) return studioNotFound();
  if (!sameOrigin(request)) return new Response(null, { status: 403 });

  // Bound the multipart envelope before parsing, then check the file itself.
  const limit = documentUploadMiB();
  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length <= 0)
    return fail("A file upload with a known size is required.", 411);
  if (length > limit * 1024 * 1024 + 64 * 1024)
    return fail(`This upload exceeds ${limit} MB.`, 413);
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Expected a file upload.");
  }

  const engagementId = form.get("engagementId");
  const deliverableId = form.get("deliverableId") || null;
  const category = form.get("category") ?? "general";
  const file = form.get("file");

  if (!isUuid(engagementId)) return fail("Choose a project.");
  if (typeof category !== "string" || !categories.includes(category))
    return fail("Choose a category.");
  if (!(file instanceof File) || !file.size)
    return fail("Choose a file to upload.");
  if (file.size > limit * 1024 * 1024)
    return fail(`This file exceeds ${limit} MB.`, 413);
  const name = file.name.trim().normalize("NFC");
  if (name.length > 200 || /[\p{Cc}\p{Cf}\\/]/u.test(name))
    return fail("Choose a shorter, plain file name.");
  if (!(await getEngagementForStaff(engagementId)))
    return fail("Project not found.", 404);

  if (deliverableId !== null) {
    if (!isUuid(deliverableId))
      return fail("Choose a deliverable for this project.");
    const [row] = await getDb()
      .select({ id: deliverables.id })
      .from(deliverables)
      .where(
        and(
          eq(deliverables.id, deliverableId),
          eq(deliverables.engagementId, engagementId)
        )
      )
      .limit(1);
    if (!row) return fail("Choose a deliverable for this project.");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const mimeType = await documentMime(name, bytes);
  if (!mimeType)
    return fail(
      "This file is damaged, unsupported or does not match its extension.",
      415
    );

  const storageKey = documentKey(engagementId.toLowerCase(), name);
  const ip = extractClientIp(request.headers);
  let stored = false;
  try {
    const { checksum } = await putObject(storageKey, bytes);
    stored = true;
    const row = await registerDocument(
      {
        engagementId,
        deliverableId,
        name,
        category,
        storageKey,
        byteSize: bytes.byteLength,
        mimeType,
        checksum,
      },
      session.email,
      ip
    );
    return Response.json({
      ok: true,
      ...row,
      status: "quarantined",
      message: "Uploaded privately. Review the file before sharing it.",
    });
  } catch {
    if (stored) {
      try {
        await removeObject(storageKey);
      } catch {
        await recordAuditEvent({
          actor: session.email,
          ip,
          action: "admin.document.cleanup_required",
          target: engagementId,
          metadata: { storageKey },
        });
      }
    }
    return fail(
      "Private storage could not save this file. Try again later.",
      503
    );
  }
}
