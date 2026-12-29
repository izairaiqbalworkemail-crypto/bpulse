/**
 * Public receipt for a filed enquiry.
 *
 * The thank-you page may show that a brief is on the studio desk. It must
 * never return the visitor's email, name or brief. Delivery flags live on
 * the payload after intake tries to send, so a later visit can still say
 * whether a confirmation left the building.
 */

export const DELIVERY_KEY = "__delivery";

export type DeliveryFlags = {
  studio: boolean;
  visitor: boolean;
};

export type EnquiryReceipt = {
  ok: true;
  filed: true;
  id: string;
  receivedAt: string | null;
  hasVisitorEmail: boolean;
  studioNotified: boolean | null;
  visitorNotified: boolean | null;
  emailOnly?: boolean;
  /** Intake kind only, never a name, email or brief. */
  kind: string | null;
};

const KIND = /^[a-z0-9-]{1,40}$/;

export function publicIntakeKind(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const kind = value.trim().toLowerCase();
  return KIND.test(kind) ? kind : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isSubmissionId(value: string | undefined | null): value is string {
  return Boolean(value && UUID.test(value));
}

export function readDelivery(payload: unknown): DeliveryFlags | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const raw = (payload as Record<string, unknown>)[DELIVERY_KEY];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const studio = (raw as Record<string, unknown>).studio;
  const visitor = (raw as Record<string, unknown>).visitor;
  if (typeof studio !== "boolean" || typeof visitor !== "boolean") return null;
  return { studio, visitor };
}

export function withDelivery(
  payload: Record<string, unknown>,
  delivery: DeliveryFlags,
): Record<string, unknown> {
  return { ...payload, [DELIVERY_KEY]: delivery };
}

export function receiptFromRow(row: {
  id: string;
  createdAt?: Date | string | null;
  email?: string | null;
  payload?: unknown;
  type?: string | null;
}): EnquiryReceipt {
  const delivery = readDelivery(row.payload);
  const receivedAt =
    row.createdAt instanceof Date
      ? row.createdAt.toISOString()
      : typeof row.createdAt === "string"
        ? row.createdAt
        : null;

  return {
    ok: true,
    filed: true,
    id: row.id,
    receivedAt,
    hasVisitorEmail: Boolean(row.email),
    studioNotified: delivery ? delivery.studio : null,
    visitorNotified: delivery ? delivery.visitor : null,
    kind: publicIntakeKind(row.type),
    ...((row.payload as Record<string, unknown> | null)?.workspaceConsent === false
      ? { emailOnly: true }
      : {}),
  };
}
