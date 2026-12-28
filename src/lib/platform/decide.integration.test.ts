import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientMemberships,
  clientOrganizations,
  deliverableReviews,
  deliverableVersions,
  deliverables,
  engagementParticipants,
  engagements,
  workspaceClients,
} from "@/lib/db/schema";
import { decideForClient } from "./client-actions";

/**
 * Client delivery decisions. Runs against a real database with migrations
 * 0014–0017 applied. Enable with
 * `RUN_INTEGRATION_TESTS=true DATABASE_URL=...`. Every fixture is removed.
 */
const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);
const TAG = "m5-decide-test";

describe.skipIf(!enabled)("Mission 005 — delivery decisions", { timeout: 60_000 }, () => {
  let clientId: string;
  let otherClient: string;
  let engagementId: string;
  let deliverableId: string;
  let version1: string;
  let version2: string;

  beforeAll(async () => {
    const db = getDb();
    const [c] = await db.insert(workspaceClients).values({ email: `${TAG}-client@example.com` }).returning({ id: workspaceClients.id });
    const [o] = await db.insert(workspaceClients).values({ email: `${TAG}-other@example.com` }).returning({ id: workspaceClients.id });
    clientId = c.id;
    otherClient = o.id;

    const [org] = await db.insert(clientOrganizations).values({ name: `${TAG} Org` }).returning({ id: clientOrganizations.id });
    await db.insert(clientMemberships).values({ organizationId: org.id, clientId, role: "owner", status: "active" });
    const [engagement] = await db
      .insert(engagements)
      .values({ organizationId: org.id, name: `${TAG} Project`, stage: "active" })
      .returning({ id: engagements.id });
    engagementId = engagement.id;
    await db.insert(engagementParticipants).values({ engagementId, clientId, role: "owner" });

    const [deliverable] = await db
      .insert(deliverables)
      .values({ engagementId, title: "Booking engine", status: "ready" })
      .returning({ id: deliverables.id });
    deliverableId = deliverable.id;

    const [v1] = await db
      .insert(deliverableVersions)
      .values({ deliverableId, version: 1, status: "submitted", submittedAt: new Date() })
      .returning({ id: deliverableVersions.id });
    version1 = v1.id;
  });

  afterAll(async () => {
    if (!enabled) return;
    const db = getDb();
    const ids = [clientId, otherClient];
    const deliverableRows = await db.select({ id: deliverables.id }).from(deliverables).where(inArray(deliverables.engagementId, [engagementId]));
    const deliverableIds = deliverableRows.map((row) => row.id);
    if (deliverableIds.length) {
      const versionRows = await db.select({ id: deliverableVersions.id }).from(deliverableVersions).where(inArray(deliverableVersions.deliverableId, deliverableIds));
      const versionIds = versionRows.map((row) => row.id);
      if (versionIds.length) await db.delete(deliverableReviews).where(inArray(deliverableReviews.deliverableVersionId, versionIds));
      await db.delete(deliverableVersions).where(inArray(deliverableVersions.deliverableId, deliverableIds));
    }
    await db.delete(deliverables).where(inArray(deliverables.engagementId, [engagementId]));
    await db.delete(engagementParticipants).where(inArray(engagementParticipants.clientId, ids));
    await db.delete(engagements).where(inArray(engagements.id, [engagementId]));
    await db.delete(clientMemberships).where(inArray(clientMemberships.clientId, ids));
    await db.delete(workspaceClients).where(inArray(workspaceClients.id, ids));
  });

  it("refuses a client who cannot read the project", async () => {
    const result = await decideForClient(
      { id: otherClient, email: `${TAG}-other@example.com`, displayName: null },
      { versionId: version1, decision: "approved" },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("not available");
  });

  it("requires a note when changes are requested", async () => {
    const result = await decideForClient(
      { id: clientId, email: `${TAG}-client@example.com`, displayName: "Client" },
      { versionId: version1, decision: "changes_requested", note: "too short" },
    );
    expect(result.ok).toBe(false);
  });

  it("records an approval against the exact version", async () => {
    const result = await decideForClient(
      { id: clientId, email: `${TAG}-client@example.com`, displayName: "Client" },
      { versionId: version1, decision: "approved", note: "Looks right." },
    );
    expect(result).toEqual({ ok: true, decision: "approved" });

    const [version] = await getDb().select().from(deliverableVersions).where(inArray(deliverableVersions.id, [version1]));
    expect(version.status).toBe("approved");
    expect(version.reviewedBy).toBe(`${TAG}-client@example.com`);

    const [deliverable] = await getDb().select().from(deliverables).where(inArray(deliverables.id, [deliverableId]));
    expect(deliverable.status).toBe("approved");

    const reviews = await getDb().select().from(deliverableReviews).where(inArray(deliverableReviews.deliverableVersionId, [version1]));
    expect(reviews).toHaveLength(1);
    expect(reviews[0].decision).toBe("approved");
  });

  it("refuses a second decision on the same version", async () => {
    const result = await decideForClient(
      { id: clientId, email: `${TAG}-client@example.com`, displayName: "Client" },
      { versionId: version1, decision: "approved" },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("already approved");
  });

  it("refuses to decide a superseded version", async () => {
    const [v2] = await getDb()
      .insert(deliverableVersions)
      .values({ deliverableId, version: 2, status: "submitted", submittedAt: new Date() })
      .returning({ id: deliverableVersions.id });
    version2 = v2.id;

    // Version 1 is already approved; the guard for a newer version is exercised
    // by attempting a decision on a fresh, older version.
    const [v0] = await getDb()
      .insert(deliverableVersions)
      .values({ deliverableId, version: 0, status: "submitted", submittedAt: new Date() })
      .returning({ id: deliverableVersions.id });

    const result = await decideForClient(
      { id: clientId, email: `${TAG}-client@example.com`, displayName: "Client" },
      { versionId: v0.id, decision: "approved" },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("newer version");

    await getDb().delete(deliverableVersions).where(inArray(deliverableVersions.id, [v0.id]));
  });

  it("accepts a decision on the latest version", async () => {
    const result = await decideForClient(
      { id: clientId, email: `${TAG}-client@example.com`, displayName: "Client" },
      { versionId: version2, decision: "changes_requested", note: "The contrast on the button still fails." },
    );
    expect(result).toEqual({ ok: true, decision: "changes_requested" });

    const [version] = await getDb().select().from(deliverableVersions).where(inArray(deliverableVersions.id, [version2]));
    expect(version.status).toBe("changes_requested");
    expect(version.reviewNote).toContain("contrast");
  });
});
