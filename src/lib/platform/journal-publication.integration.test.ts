import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import {
  clientMemberships,
  clientNotifications,
  clientOrganizations,
  engagementParticipants,
  engagements,
  milestones,
  projectDocuments,
  projectUpdates,
  workspaceClients,
} from "@/lib/db/schema";
import { publishUpdate, saveMilestone, saveUpdate, withdrawUpdate } from "./admin-actions";
import { getProjectRoadmap, getProjectUpdates } from "./queries";

const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);
const { session } = vi.hoisted(() => ({
  session: vi.fn(() => ({ email: "journal@example.test" }) as { email: string } | null),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/security/studio-auth", () => ({
  readSessionFromCookieHeader: session,
  extractClientIp: vi.fn(),
}));
vi.mock("@/lib/security/audit-log", () => ({ recordAuditEvent: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendNotificationEmail: vi.fn() }));

describe.skipIf(!enabled)("Project journal and roadmap", { timeout: 60_000 }, () => {
  const organizationId = randomUUID();
  const clientId = randomUUID();
  const engagementId = randomUUID();
  const other = randomUUID();
  const externalImage = randomUUID();
  const screenshotId = randomUUID();
  const externalMilestone = randomUUID();
  const draft = {
    engagementId,
    title: "Checkout",
    changed: "Added the booking calendar.",
    keptUpdateRef: randomUUID(),
  };
  const notices = () =>
    getDb().select().from(clientNotifications).where(eq(clientNotifications.clientId, clientId));

  beforeAll(async () => {
    const db = getDb();
    await db.insert(clientOrganizations).values({ id: organizationId, name: "Journal test" });
    await db.insert(workspaceClients).values({ id: clientId, email: `${clientId}@example.test` });
    await db.insert(clientMemberships).values({ organizationId, clientId, status: "active" });
    await db.insert(engagements).values([
      { id: engagementId, organizationId, name: "Bookings" },
      { id: other, organizationId, name: "Private" },
    ]);
    await db.insert(engagementParticipants).values({ engagementId, clientId });
    await db.insert(milestones).values({ id: externalMilestone, engagementId: other, title: "Private" });
    const image = { mimeType: "image/png", name: "calendar.png", status: "available" };
    await db.insert(projectDocuments).values([
      { ...image, engagementId: other, id: externalImage, storageKey: externalImage },
      { ...image, engagementId, id: screenshotId, storageKey: screenshotId },
    ]);
  });

  afterAll(async () => {
    const db = getDb();
    await db.delete(clientOrganizations).where(eq(clientOrganizations.id, organizationId));
    await db.delete(workspaceClients).where(eq(workspaceClients.id, clientId));
  });

  it("denies expired sessions, cross-project assets and unassigned bylines", async () => {
    session.mockReturnValueOnce(null);
    expect((await saveUpdate(draft)).ok).toBe(false);
    for (const change of [
      { screenshotId: externalImage },
      { milestoneId: externalMilestone },
      { engineerName: "Unknown" },
    ]) {
      expect((await saveUpdate({ ...draft, ...change })).ok).toBe(false);
    }
  });

  it("prevents publishing a preview with a revoked screenshot", async () => {
    const saved = await saveUpdate({ ...draft, keptUpdateRef: undefined, screenshotId });
    if (!saved.ok || !saved.id) throw new Error("Draft not saved.");
    await getDb()
      .update(projectDocuments)
      .set({ status: "revoked" })
      .where(eq(projectDocuments.id, screenshotId));
    expect((await publishUpdate({ updateId: saved.id, expectedVersion: 1 })).ok).toBe(false);
  });

  it("publishes once, replaces notices on correction, and keeps withdrawn sources hidden on retry", async () => {
    const saved = await saveUpdate(draft);
    if (!saved.ok || !saved.id) throw new Error("Draft not saved.");
    const input = { updateId: saved.id, expectedVersion: 1 };
    const feed = async () => (await getProjectUpdates(clientId, engagementId))?.updates;
    expect(await feed()).toEqual([]);
    const published = await Promise.all([publishUpdate(input), publishUpdate(input)]);
    expect(published.filter((result) => result.ok)).toHaveLength(1);
    expect(await feed()).toMatchObject([{ title: draft.title, status: "published" }]);
    const firstNotice = (await notices()).find((item) => item.kind === "update");
    expect(firstNotice?.body).not.toContain(draft.changed);
    const correction = {
      ...draft,
      keptUpdateRef: undefined,
      id: saved.id,
      expectedVersion: 1,
      status: "corrected",
      changed: "Changed date selection.",
    };
    expect((await saveUpdate(correction)).ok).toBe(true);
    expect((await saveUpdate(correction)).ok).toBe(false);
    expect(await feed()).toMatchObject([{ changed: correction.changed, status: "corrected", version: 2 }]);
    const updated = (await notices()).filter((item) => item.kind === "update");
    expect(updated).toHaveLength(1);
    expect(updated[0].id).not.toBe(firstNotice?.id);
    expect((await withdrawUpdate({ ...input, status: "published" })).ok).toBe(false);
    expect((await withdrawUpdate({ ...input, expectedVersion: 2, status: "corrected" })).ok).toBe(true);
    expect((await saveUpdate(draft)).ok).toBe(false);
    expect((await publishUpdate({ ...input, expectedVersion: 2 })).ok).toBe(false);
    expect(await feed()).toEqual([]);
    expect((await notices()).filter((item) => item.kind === "update")).toEqual([]);
    const [record] = await getDb().select().from(projectUpdates).where(eq(projectUpdates.id, saved.id));
    expect(record.keptUpdateRef).toBe(draft.keptUpdateRef);
  });

  it("requires a client explanation for rescheduling, preserves the former date and rejects stale edits", async () => {
    const input = { engagementId, title: "Checkout test", targetAt: "2026-12-24" };
    const saved = await saveMilestone(input);
    if (!saved.ok || !saved.id) throw new Error("Milestone not saved.");
    const read = async () => (await getProjectRoadmap(clientId, engagementId))?.milestones[0];
    const revision = {
      ...input,
      id: saved.id,
      expectedRevision: (await read())?.updatedAt.toISOString(),
      targetAt: "2027-01-04",
    };
    expect((await saveMilestone(revision)).ok).toBe(false);
    const change = {
      ...revision, revisionReason: "Additional payment checks.",
      delayReason: "Payment provider outage.", recoveryPlan: "Retest with the provider on Monday.",
    };
    expect((await saveMilestone(change)).ok).toBe(true);
    expect((await saveMilestone(change)).ok).toBe(false);
    expect(await read()).toMatchObject({
      previousTargetAt: new Date(input.targetAt),
      targetAt: new Date(revision.targetAt),
      revisionReason: change.revisionReason,
      delayReason: change.delayReason,
      recoveryPlan: change.recoveryPlan,
    });
  });
});
