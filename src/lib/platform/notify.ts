import { and, eq, inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientMemberships,
  clientNotifications,
  engagementParticipants,
  engagements,
  notificationPreferences,
  workspaceClients,
} from "@/lib/db/schema";
import { sendNotificationEmail } from "@/lib/email";
import { engagementReference } from "./access";

/**
 * Client notifications.
 *
 * The in-app record is written first and unconditionally for every eligible
 * recipient. Email is a best-effort follow-up whose outcome is recorded on the
 * row, so a mail outage never loses the notification and never blocks the
 * action that produced it.
 *
 * A disabled preference suppresses the email, not the record: the client still
 * sees the item when they open the workspace. Security and account kinds are
 * never suppressed.
 */

export const NOTIFICATION_KINDS = [
  "message",
  "update",
  "deliverable",
  "approval",
  "changes_requested",
  "milestone",
  "decision",
  "security",
  "account",
] as const;

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

/** Kinds that are part of the relationship, not optional marketing. */
const ESSENTIAL: ReadonlySet<string> = new Set(["security", "account"]);

export type NotificationInput = {
  kind: NotificationKind;
  title: string;
  body: string;
  href?: string;
  /** Override the default essential rule. */
  essential?: boolean;
};

export type NotificationResult = {
  recipients: number;
  emailed: number;
  failed: number;
  suppressed: number;
};

/** Every active participant of an engagement, by client id. */
export async function participantsForEngagement(engagementId: string): Promise<string[]> {
  const rows = await getDb()
    .select({ clientId: engagementParticipants.clientId })
    .from(engagementParticipants)
    .innerJoin(engagements, eq(engagements.id, engagementParticipants.engagementId))
    .innerJoin(
      clientMemberships,
      and(
        eq(clientMemberships.clientId, engagementParticipants.clientId),
        eq(clientMemberships.organizationId, engagements.organizationId),
      ),
    )
    .where(and(eq(engagementParticipants.engagementId, engagementId), eq(clientMemberships.status, "active"), eq(engagements.visibility, "published")));
  return rows.map((row) => row.clientId);
}

/** Write the in-app record and attempt the email. Never throws. */
export async function notifyClients(
  clientIds: readonly string[],
  input: NotificationInput,
): Promise<NotificationResult> {
  const unique = [...new Set(clientIds)].filter(
    (id) => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id),
  );
  const result: NotificationResult = { recipients: 0, emailed: 0, failed: 0, suppressed: 0 };
  if (!unique.length) return result;

  const essential = input.essential ?? ESSENTIAL.has(input.kind);

  const [clients, preferences] = await Promise.all([
    getDb()
      .select({ id: workspaceClients.id, email: workspaceClients.email, name: workspaceClients.displayName })
      .from(workspaceClients)
      .where(inArray(workspaceClients.id, unique)),
    getDb()
      .select({ clientId: notificationPreferences.clientId, kind: notificationPreferences.kind, enabled: notificationPreferences.enabled })
      .from(notificationPreferences)
      .where(and(inArray(notificationPreferences.clientId, unique), eq(notificationPreferences.kind, input.kind))),
  ]);

  const off = new Set(
    preferences.filter((row) => !row.enabled).map((row) => row.clientId),
  );

  for (const client of clients) {
    const suppressed = !essential && off.has(client.id);
    const [row] = await getDb()
      .insert(clientNotifications)
      .values({
        clientId: client.id,
        kind: input.kind,
        title: input.title,
        body: input.body,
        href: input.href ?? null,
        delivery: suppressed ? "not_sent" : "pending",
      })
      .returning({ id: clientNotifications.id });

    if (!row) continue;
    result.recipients += 1;
    if (suppressed) {
      result.suppressed += 1;
      continue;
    }

    try {
      await sendNotificationEmail({
        to: client.email,
        subject: input.title,
        body: input.body,
        href: input.href,
      });
      await getDb()
        .update(clientNotifications)
        .set({ delivery: "sent" })
        .where(eq(clientNotifications.id, row.id));
      result.emailed += 1;
    } catch (error) {
      // A failed email keeps the in-app record and says so on the row.
      await getDb()
        .update(clientNotifications)
        .set({ delivery: "failed" })
        .where(eq(clientNotifications.id, row.id));
      result.failed += 1;
      console.error("[notify] email failed; in-app record kept", {
        kind: input.kind,
        message: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  return result;
}

/** Notify everyone who participates in an engagement. */
export async function notifyEngagement(
  engagementId: string,
  input: NotificationInput,
): Promise<NotificationResult> {
  const recipients = await participantsForEngagement(engagementId);
  return notifyClients(recipients, input);
}

export function engagementLabel(id: string): string {
  return engagementReference(id);
}
