import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { getDb } from "@/lib/db";
import { clientOrganizations, deliverables, deliverableVersions, engagements, milestones, projectDocuments } from "@/lib/db/schema";
import { createDeliverable, submitDeliverableVersion } from "./admin-actions";
import { notifyEngagement } from "./notify";

const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);
const { session } = vi.hoisted(() => ({ session: vi.fn(() => ({ email: "desk@example.test" } as { email: string } | null)) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/security/studio-auth", () => ({ readSessionFromCookieHeader: session, extractClientIp: vi.fn() }));
vi.mock("@/lib/security/audit-log", () => ({ recordAuditEvent: vi.fn() }));
vi.mock("./notify", () => ({ notifyEngagement: vi.fn(), notifyClients: vi.fn() }));

// Use real PostgreSQL locks and ownership checks. Only the request context and
// notification/audit sinks are replaced so the fixtures cannot trigger email.
describe.skipIf(!enabled)("Submitting versioned deliveries", { timeout: 60_000 }, () => {
  const organizationId = randomUUID();
  const engagementId = randomUUID();
  const other = randomUUID();
  const screenshotId = randomUUID();
  const crossProject = randomUUID();
  const pending = randomUUID();
  const milestoneId = randomUUID();
  const draft = {
    deliverableId: randomUUID(),
    previousVersionId: null,
    notes: "Added the booking calendar.",
    reviewGuide: "Check which dates are selectable.",
    screenshotId,
    demoUrl: "https://example.test/build",
    walkthroughUrl: "https://example.test/video",
  };

  beforeAll(async () => {
    const db = getDb();
    await db.insert(clientOrganizations).values({ id: organizationId, name: "Delivery test" });
    await db.insert(engagements).values([
      { id: engagementId, organizationId, name: "Calendar" },
      { id: other, organizationId, name: "Other" },
    ]);
    await db.insert(milestones).values({ id: milestoneId, engagementId: other, title: "Planning" });
    await db.insert(deliverables).values({ id: draft.deliverableId, engagementId, title: "Date selection" });
    const raster = { mimeType: "image/png", status: "available", name: "calendar.png" };
    await db.insert(projectDocuments).values([
      { ...raster, engagementId, id: screenshotId, storageKey: screenshotId },
      { ...raster, engagementId: other, id: crossProject, storageKey: crossProject },
      { ...raster, engagementId, id: pending, storageKey: pending, status: "quarantined" },
    ]);
  });
  afterAll(async () => {
    await getDb().delete(clientOrganizations).where(eq(clientOrganizations.id, organizationId));
  });

  it("requires an active studio session", async () => {
    session.mockReturnValueOnce(null);
    expect((await submitDeliverableVersion(draft)).ok).toBe(false);
  });

  it("rejects a milestone from another project in the same organization", async () => {
    const result = await createDeliverable({ engagementId, title: "Wrong project", milestoneId });
    expect(result.ok).toBe(false);
  });

  it("rejects cross-project or quarantined files and unsafe links", async () => {
    for (const changes of [
      { screenshotId: crossProject }, { fileIds: [crossProject] }, { screenshotId: pending },
      { walkthroughUrl: "javascript:alert(1)" },
    ]) {
      expect((await submitDeliverableVersion({ ...draft, ...changes })).ok).toBe(false);
    }
    expect(notifyEngagement).not.toHaveBeenCalled();
  });

  it("saves evidence and notifies only once for simultaneous submissions", async () => {
    const outcomes = await Promise.all([submitDeliverableVersion(draft), submitDeliverableVersion(draft)]);
    expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(1);
    const versions = await getDb().select().from(deliverableVersions)
      .where(eq(deliverableVersions.deliverableId, draft.deliverableId));
    expect(versions).toHaveLength(1);
    expect(versions[0]).toMatchObject({
      version: 1, status: "submitted", screenshotId, reviewGuide: draft.reviewGuide, walkthroughUrl: draft.walkthroughUrl,
    });
    expect(notifyEngagement).toHaveBeenCalledTimes(1);
  });
});
