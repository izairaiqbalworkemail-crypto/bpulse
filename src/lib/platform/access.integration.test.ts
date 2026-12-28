import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientMemberships,
  clientOrganizations,
  engagementParticipants,
  engagements,
  workspaceClients,
} from "@/lib/db/schema";
import {
  accessReason,
  accessibleEngagement,
  accessibleEngagementIds,
  allAccessible,
  canAccessEngagement,
  listAccessibleEngagements,
  listClientOrganizations,
} from "@/lib/platform/access";

/**
 * Authorization for the client platform. Runs against a real database with
 * migrations 0014–0017 applied. Enable with
 * `RUN_INTEGRATION_TESTS=true DATABASE_URL=...`. Every fixture is removed.
 *
 * The rule under test: a client may read an engagement only when they hold an
 * active membership in its organization AND an explicit participant row AND the
 * engagement is published. Each condition is broken in turn.
 */
const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);
const TAG = "m5-access-test";

describe.skipIf(!enabled)("Mission 005 — client authorization", { timeout: 60_000 }, () => {
  let orgA: string;
  let orgB: string;
  let ada: string;
  let grace: string;
  let outsider: string;
  let engagementA: string;
  let engagementB: string;
  let internalEngagement: string;
  let noMembership: string;

  beforeAll(async () => {
    const db = getDb();
    const [a] = await db.insert(workspaceClients).values({ email: `${TAG}-ada@example.com` }).returning({ id: workspaceClients.id });
    const [g] = await db.insert(workspaceClients).values({ email: `${TAG}-grace@example.com` }).returning({ id: workspaceClients.id });
    const [o] = await db.insert(workspaceClients).values({ email: `${TAG}-outsider@example.com` }).returning({ id: workspaceClients.id });
    ada = a.id;
    grace = g.id;
    outsider = o.id;

    const [oa] = await db.insert(clientOrganizations).values({ name: `${TAG} Northwind` }).returning({ id: clientOrganizations.id });
    const [ob] = await db.insert(clientOrganizations).values({ name: `${TAG} Cobalt` }).returning({ id: clientOrganizations.id });
    orgA = oa.id;
    orgB = ob.id;

    // Ada owns org A and is a participant. Grace owns org B and is a participant.
    await db.insert(clientMemberships).values([
      { organizationId: orgA, clientId: ada, role: "owner", status: "active" },
      { organizationId: orgB, clientId: grace, role: "owner", status: "active" },
      // A member of org A who is NOT a participant: must see nothing.
      { organizationId: orgA, clientId: outsider, role: "member", status: "active" },
    ]);

    const [ea] = await db.insert(engagements).values({ organizationId: orgA, name: "Booking platform", stage: "active" }).returning({ id: engagements.id });
    const [eb] = await db.insert(engagements).values({ organizationId: orgB, name: "Member portal", stage: "scoping" }).returning({ id: engagements.id });
    const [ei] = await db.insert(engagements).values({ organizationId: orgA, name: "Internal restructure", visibility: "internal" }).returning({ id: engagements.id });
    const [en] = await db.insert(engagements).values({ organizationId: orgA, name: "No membership project" }).returning({ id: engagements.id });
    engagementA = ea.id;
    engagementB = eb.id;
    internalEngagement = ei.id;
    noMembership = en.id;

    await db.insert(engagementParticipants).values([
      { engagementId: engagementA, clientId: ada, role: "owner" },
      { engagementId: engagementB, clientId: grace, role: "owner" },
      { engagementId: internalEngagement, clientId: ada, role: "owner" },
      { engagementId: noMembership, clientId: grace, role: "member" },
    ]);
  });

  afterAll(async () => {
    if (!enabled) return;
    const db = getDb();
    await db.delete(engagementParticipants).where(inArray(engagementParticipants.clientId, [ada, grace, outsider]));
    await db.delete(engagements).where(inArray(engagements.organizationId, [orgA, orgB]));
    await db.delete(clientMemberships).where(inArray(clientMemberships.clientId, [ada, grace, outsider]));
    await db.delete(clientOrganizations).where(inArray(clientOrganizations.id, [orgA, orgB]));
    await db.delete(workspaceClients).where(inArray(workspaceClients.id, [ada, grace, outsider]));
  });

  it("allows the owner participant to read their own engagement", async () => {
    expect(await canAccessEngagement(ada, engagementA)).toBe(true);
    expect(await accessReason(ada, engagementA)).toBe("allowed");
    const row = await accessibleEngagement(ada, engagementA);
    expect(row?.name).toBe("Booking platform");
  });

  it("denies another client's engagement", async () => {
    expect(await canAccessEngagement(grace, engagementA)).toBe(false);
    expect(await accessibleEngagement(grace, engagementA)).toBeNull();
    expect(await accessReason(grace, engagementA)).toContain("membership");
  });

  it("denies a member of the organization who is not a participant", async () => {
    // Outsider holds an active membership in org A but has no participant row.
    expect(await accessReason(outsider, engagementA)).toBe("not a participant");
    expect(await accessibleEngagement(outsider, engagementA)).toBeNull();
  });

  it("denies an engagement the client has no membership for", async () => {
    // Grace is a participant but has no membership in org A.
    expect(await accessReason(grace, noMembership)).toContain("membership");
  });

  it("hides an internal engagement even from its owner", async () => {
    expect(await accessReason(ada, internalEngagement)).toBe("engagement is internal");
    expect(await accessibleEngagement(ada, internalEngagement)).toBeNull();
  });

  it("denies a revoked membership immediately", async () => {
    await getDb()
      .update(clientMemberships)
      .set({ status: "revoked", revokedAt: new Date() })
      .where(inArray(clientMemberships.clientId, [ada]));
    expect(await canAccessEngagement(ada, engagementA)).toBe(false);
    expect(await accessReason(ada, engagementA)).toBe("membership is revoked");
    // Restore.
    await getDb()
      .update(clientMemberships)
      .set({ status: "active", revokedAt: null })
      .where(inArray(clientMemberships.clientId, [ada]));
    expect(await canAccessEngagement(ada, engagementA)).toBe(true);
  });

  it("never returns another client's engagement in a list", async () => {
    const ids = await accessibleEngagementIds(ada);
    expect(ids).toContain(engagementA);
    expect(ids).not.toContain(engagementB);
    expect(ids).not.toContain(internalEngagement);

    const list = await listAccessibleEngagements(ada);
    expect(list.map((row) => row.id)).not.toContain(engagementB);
  });

  it("lists only the organizations the client belongs to", async () => {
    const orgs = await listClientOrganizations(ada);
    expect(orgs.map((org) => org.id)).toEqual([orgA]);
  });

  it("refuses a bulk access check when any id is not allowed", async () => {
    expect(await allAccessible(ada, [engagementA])).toBe(true);
    expect(await allAccessible(ada, [engagementA, engagementB])).toBe(false);
    expect(await allAccessible(ada, [])).toBe(false);
    expect(await allAccessible(ada, ["not-a-uuid"])).toBe(false);
  });

  it("rejects malformed identifiers without touching the database", async () => {
    expect(await accessibleEngagement("nope", engagementA)).toBeNull();
    expect(await accessibleEngagement(ada, "nope")).toBeNull();
    expect(await canAccessEngagement("", "")).toBe(false);
  });
});
