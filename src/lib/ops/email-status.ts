import { desc, like } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { auditLog } from "@/db/schema/ops";

/**
 * Email delivery, recorded in the append-only ops audit log.
 *
 * `emailConfigured` only proves a key exists. This proves a message actually
 * left the system, which is what "the studio will be notified" means. The
 * reason is stored as a short class, never the recipient or the brief.
 */
export type EmailOutcome = "accepted" | "delivered" | "failed";

export async function noteEmailOutcome(
  outcome: EmailOutcome,
  reason?: string,
): Promise<void> {
  try {
    await getDb()
      .insert(auditLog)
      .values({
        actor: "system",
        action: `email.${outcome}`,
        target: "intake",
        metadata: reason ? { reason: publicEmailReason(reason) } : null,
      });
  } catch (err) {
    // A status record must never cost the visitor their enquiry.
    console.warn("[email-status] could not record the outcome", {
      message: err instanceof Error ? err.message : "unknown",
    });
  }
}

export type EmailStatus = {
  delivered: boolean;
  reason: string | null;
  at: string | null;
};

/** Public status may name a class of failure, never a vendor payload. */
export function publicEmailReason(reason: string | null): string | null {
  if (!reason) return null;
  if (["recipient_rejected","domain_unverified","delivery_pending"].includes(reason)) return reason;
  const value = reason.toLowerCase();
  if (value.includes("not verified")) return "domain_unverified";
  if (value.includes("testing email") || value.includes("example.com")) {
    return "recipient_rejected";
  }
  if (value.includes("invalid") && value.includes("to")) return "recipient_rejected";
  return "send_failed";
}

/** Visitor-facing send failure. Never include the vendor payload. */
export function publicSendFailure(): string {
  return "Email could not be sent. Please write to the studio directly.";
}

export async function readEmailStatus(): Promise<EmailStatus> {
  try {
    const [row] = await getDb()
      .select({
        action: auditLog.action,
        createdAt: auditLog.createdAt,
        metadata: auditLog.metadata,
      })
      .from(auditLog)
      .where(like(auditLog.action, "email.%"))
      .orderBy(desc(auditLog.createdAt))
      .limit(1);

    if (!row) return { delivered: false, reason: null, at: null };

    const metadata =
      row.metadata && typeof row.metadata === "object"
        ? (row.metadata as Record<string, unknown>)
        : {};
    return {
      delivered: row.action === "email.delivered" && metadata.verified === true,
      reason: row.action === "email.accepted" ? "delivery_pending" : typeof metadata.reason === "string" ? metadata.reason : null,
      at: row.createdAt?.toISOString() ?? null,
    };
  } catch {
    return { delivered: false, reason: null, at: null };
  }
}