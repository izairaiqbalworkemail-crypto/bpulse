import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq, inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { clientNotifications, notificationPreferences, workspaceClients } from "@/lib/db/schema";
import { notifyClients } from "./notify";

/**
 * Notification delivery. Runs against a real database. Enable with
 * `RUN_INTEGRATION_TESTS=true DATABASE_URL=...`. Every fixture is removed.
 *
 * The in-app record must survive a mail failure, and a disabled preference must
 * suppress the email without deleting the record. Essential kinds are never
 * suppressed.
 */
const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);
const TAG = "m5-notify-test";

describe.skipIf(!enabled)("Mission 005 — notifications", { timeout: 60_000 }, () => {
  let clientId: string;

  beforeAll(async () => {
    const [client] = await getDb()
      .insert(workspaceClients)
      .values({ email: `${TAG}@example.com` })
      .returning({ id: workspaceClients.id });
    clientId = client.id;
  });

  afterAll(async () => {
    if (!enabled) return;
    const db = getDb();
    await db.delete(clientNotifications).where(inArray(clientNotifications.clientId, [clientId]));
    await db.delete(notificationPreferences).where(inArray(notificationPreferences.clientId, [clientId]));
    await db.delete(workspaceClients).where(inArray(workspaceClients.id, [clientId]));
  });

  it("keeps the in-app record when the email cannot be sent", async () => {
    const result = await notifyClients([clientId], {
      kind: "update",
      title: "Payments are connected",
      body: "The booking engine records a payment.",
      href: "/workspace/projects/x/updates",
    });

    expect(result.recipients).toBe(1);
    // No Resend key in the test environment, so the email fails and the record
    // stays with delivery = failed.
    expect(result.failed).toBe(1);

    const rows = await getDb()
      .select()
      .from(clientNotifications)
      .where(and(eq(clientNotifications.clientId, clientId), eq(clientNotifications.title, "Payments are connected")));
    expect(rows).toHaveLength(1);
    expect(rows[0].delivery).toBe("failed");
    expect(rows[0].readAt).toBeNull();
  });

  it("suppresses an optional notification when the preference is off, but keeps the record", async () => {
    await getDb()
      .insert(notificationPreferences)
      .values({ clientId, kind: "milestone", enabled: false })
      .onConflictDoUpdate({ target: [notificationPreferences.clientId, notificationPreferences.kind], set: { enabled: false } });

    const result = await notifyClients([clientId], {
      kind: "milestone",
      title: "A milestone is waiting",
      body: "Review the milestone.",
    });

    expect(result.suppressed).toBe(1);
    expect(result.emailed).toBe(0);

    const rows = await getDb()
      .select()
      .from(clientNotifications)
      .where(and(eq(clientNotifications.clientId, clientId), eq(clientNotifications.title, "A milestone is waiting")));
    expect(rows).toHaveLength(1);
    expect(rows[0].delivery).toBe("not_sent");
  });

  it("never suppresses a security notification", async () => {
    const result = await notifyClients([clientId], {
      kind: "security",
      title: "A new sign-in",
      body: "A new device signed in to your workspace.",
      essential: true,
    });
    expect(result.suppressed).toBe(0);
    expect(result.recipients).toBe(1);
  });

  it("ignores malformed recipient ids", async () => {
    const result = await notifyClients(["not-a-uuid"], { kind: "update", title: "x", body: "y" });
    expect(result.recipients).toBe(0);
  });
});
