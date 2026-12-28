import { createHash } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";

import { auditLog } from "@/db/schema/ops";
import { getDb } from "@/lib/db";
import {
  engagements,
  projectDocuments,
  type ProjectDocument,
} from "@/lib/db/schema";
import { recordAuditEvent } from "@/lib/security/audit-log";
import { checkScan, documentMime, verifiedDocument } from "./document-content";
import { removeObject } from "./storage";

const ipHash = (ip: string) => createHash("sha256").update(ip).digest("hex");

type Upload = Pick<
  ProjectDocument,
  | "engagementId"
  | "name"
  | "deliverableId"
  | "category"
  | "storageKey"
  | "byteSize"
  | "mimeType"
  | "checksum"
>;

export async function registerDocument(
  upload: Upload,
  actor: string,
  ip: string
) {
  return getDb().transaction(async (tx) => {
    // Serialize versions by project. Every revision retains its own immutable bytes and ACL.
    await tx
      .select({ id: engagements.id })
      .from(engagements)
      .where(eq(engagements.id, upload.engagementId))
      .for("update");
    const [latest] = await tx
      .select({ version: projectDocuments.version })
      .from(projectDocuments)
      .where(
        and(
          eq(projectDocuments.engagementId, upload.engagementId),
          eq(projectDocuments.name, upload.name),
          eq(projectDocuments.category, upload.category)
        )
      )
      .orderBy(desc(projectDocuments.version))
      .limit(1);
    const version = (latest?.version ?? 0) + 1;
    const [row] = await tx
      .insert(projectDocuments)
      .values({ ...upload, version, uploadedBy: actor, status: "quarantined" })
      .returning({ id: projectDocuments.id });
    await tx.insert(auditLog).values({
      actor,
      ipHash: ipHash(ip),
      action: "admin.document.upload",
      target: row.id,
      metadata: {
        engagementId: upload.engagementId,
        byteSize: upload.byteSize,
        version,
      },
    });
    return { id: row.id, version };
  });
}

type Outcome =
  | { ok: true; message: string; engagementId: string }
  | { ok: false; error: string };

/** Caller verifies the studio session. Both API and server action use these exact transitions. */
export async function changeDocumentStatus(
  id: string,
  status: "available" | "revoked",
  actor: string,
  ip: string
): Promise<Outcome> {
  const [document] = await getDb()
    .select()
    .from(projectDocuments)
    .where(eq(projectDocuments.id, id))
    .limit(1);
  if (!document) return { ok: false, error: "Document not found." };
  const { engagementId } = document;
  if (document.status === "revoked" || document.status === status) {
    return {
      ok: false,
      error: "The file status has changed. Refresh to see its current state.",
    };
  }

  let scan = null;
  if (status === "available") {
    const stored = await verifiedDocument(document);
    if (
      !stored ||
      (await documentMime(document.name, stored.bytes)) !== document.mimeType
    ) {
      return {
        ok: false,
        error: "The stored file could not be verified. It is still private.",
      };
    }
    scan = await checkScan(stored.bytes);
    if (scan === "blocked") {
      await recordAuditEvent({
        actor,
        ip,
        action: "admin.document.scan_blocked",
        target: id,
        metadata: { engagementId },
      });
      return {
        ok: false,
        error:
          "The file did not pass a malware scan. Check the scanner and the original file.",
      };
    }
  }

  const updated = await getDb().transaction(async (tx) => {
    const [row] = await tx
      .update(projectDocuments)
      .set({ status, revokedAt: status === "revoked" ? new Date() : null })
      .where(
        and(
          eq(projectDocuments.id, id),
          inArray(
            projectDocuments.status,
            status === "available"
              ? ["quarantined"]
              : ["quarantined", "available"]
          )
        )
      )
      .returning({ id: projectDocuments.id });
    if (!row) return false;
    await tx.insert(auditLog).values({
      actor,
      ipHash: ipHash(ip),
      action: "admin.document." + status,
      target: id,
      metadata: { engagementId, scan },
    });
    return true;
  });
  if (!updated)
    return {
      ok: false,
      error: "The file status has changed. Refresh to check it.",
    };

  if (status === "revoked") {
    try {
      if (!document.storageKey.startsWith(`engagements/${engagementId}/`))
        throw new Error("Wrong project.");
      await removeObject(document.storageKey);
    } catch {
      await recordAuditEvent({
        actor,
        ip,
        action: "admin.document.cleanup_required",
        target: id,
        metadata: { engagementId },
      });
      return {
        ok: true,
        engagementId,
        message:
          "Access revoked. Private storage cleanup still needs attention.",
      };
    }
  }
  return {
    ok: true,
    engagementId,
    message:
      status === "available" ? "Shared with the client." : "Access revoked.",
  };
}
