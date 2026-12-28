import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq, inArray, sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientProjectView,
  clientSyncQueue,
  submissions,
  workspaceClients,
} from "@/lib/db/schema";
import { readRequests } from "@/lib/workspace/projection";
import {
  enqueueClient,
  enqueueStale,
  enqueueSync,
  MAX_ATTEMPTS,
  retrySync,
  runSyncQueue,
  syncOverview,
} from "@/lib/workspace/sync";
import { KeptUnavailable, type KeptEnquiry } from "@/lib/workspace/kept";

/**
 * Runs against a real database with migration 0010 applied. Enable with
 * `RUN_INTEGRATION_TESTS=true DATABASE_URL=...`. Every fixture is removed.
 * Kept is never called: the fetcher is injected.
 */
const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);
const TAG = "m3-sync-test";

type Fake = (client: { id: string; email: string }, ids: string[]) => Promise<Map<string, KeptEnquiry>>;

function returning(values: Record<string, KeptEnquiry>): Fake {
  return async (_client, ids) => new Map(ids.filter((id) => id in values).map((id) => [id, values[id]]));
}

describe.skipIf(!enabled)("Mission 003 — durable synchronization", { timeout: 60_000 }, () => {
  let clientA: string;
  let clientB: string;
  let a1: string;
  let a2: string;
  let b1: string;

  beforeAll(async () => {
    const db = getDb();
    const [ca] = await db.insert(workspaceClients).values({ email: `${TAG}-a@example.com`, displayName: "Grace Hopper" }).returning({ id: workspaceClients.id });
    const [cb] = await db.insert(workspaceClients).values({ email: `${TAG}-b@example.com` }).returning({ id: workspaceClients.id });
    clientA = ca.id;
    clientB = cb.id;
    const [s1] = await db.insert(submissions).values({ type: "project-enquiry", email: `${TAG}-a@example.com`, requestId: `${TAG}-a1`, clientId: clientA, payload: { message: "one" } }).returning({ id: submissions.id });
    const [s2] = await db.insert(submissions).values({ type: "contact", email: `${TAG}-a@example.com`, requestId: `${TAG}-a2`, clientId: clientA, payload: { message: "two" } }).returning({ id: submissions.id });
    const [s3] = await db.insert(submissions).values({ type: "project-enquiry", email: `${TAG}-b@example.com`, requestId: `${TAG}-b1`, clientId: clientB, payload: { message: "three" } }).returning({ id: submissions.id });
    a1 = s1.id;
    a2 = s2.id;
    b1 = s3.id;
  });

  afterAll(async () => {
    if (!enabled) return;
    const db = getDb();
    await db.delete(clientProjectView).where(inArray(clientProjectView.clientId, [clientA, clientB]));
    await db.delete(clientSyncQueue).where(inArray(clientSyncQueue.clientId, [clientA, clientB]));
    await db.delete(submissions).where(inArray(submissions.id, [a1, a2, b1]));
    await db.delete(workspaceClients).where(inArray(workspaceClients.id, [clientA, clientB]));
  });

  beforeEach(async () => {
    if (!enabled) return;
    const db = getDb();
    await db.delete(clientProjectView).where(inArray(clientProjectView.clientId, [clientA, clientB]));
    await db.delete(clientSyncQueue).where(inArray(clientSyncQueue.clientId, [clientA, clientB]));
  });

  it("enqueues durably and idempotently", async () => {
    expect(await enqueueSync(clientA, [a1, a2])).toBe(2);
    expect(await enqueueSync(clientA, [a1])).toBe(0);
    const rows = await getDb().select().from(clientSyncQueue).where(eq(clientSyncQueue.clientId, clientA));
    expect(rows).toHaveLength(2);
  });

  it("applies approved observations and clears the queue", async () => {
    await enqueueSync(clientA, [a1, a2]);
    const report = await runSyncQueue({ fetch: returning({ [a1]: { status: "active", representative: "aneeb" }, [a2]: { status: null, representative: null } }) });
    // Scoped to this fixture: the shared test database may hold other work.
    expect(report.synced).toBeGreaterThanOrEqual(2);

    const rows = await getDb().select().from(clientProjectView).where(inArray(clientProjectView.submissionId, [a1, a2]));
    expect(rows).toHaveLength(2);
    expect(rows.find((row) => row.submissionId === a1)).toMatchObject({ status: "active", representative: "aneeb", syncState: "synced" });
    expect(rows.find((row) => row.submissionId === a2)).toMatchObject({ status: null, representative: null, syncState: "synced" });

    const queue = await getDb().select().from(clientSyncQueue).where(inArray(clientSyncQueue.submissionId, [a1, a2]));
    expect(queue).toHaveLength(0);
  });

  it("is idempotent: replaying a run writes one row and does not duplicate work", async () => {
    await enqueueSync(clientA, [a1]);
    const fetch = returning({ [a1]: { status: "active", representative: "aneeb" } });
    await runSyncQueue({ fetch });
    const first = await getDb().select().from(clientProjectView).where(eq(clientProjectView.submissionId, a1));
    // Nothing is due for this submission, so a second run does not touch it.
    await runSyncQueue({ fetch });
    const after = await getDb().select().from(clientProjectView).where(eq(clientProjectView.submissionId, a1));
    expect(after).toHaveLength(1);
    expect(after[0].sourceVersion).toBe(first[0].sourceVersion);
  });

  it("backs off with bounded retries and dead-letters to a failed projection", async () => {
    await enqueueSync(clientA, [a1]);
    const down: Fake = async () => {
      throw new KeptUnavailable("down");
    };
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      const report = await runSyncQueue({ fetch: down });
      expect(report.failed).toBe(1);
      if (attempt < MAX_ATTEMPTS) {
        await getDb().update(clientSyncQueue).set({ nextAttemptAt: sql`now()` }).where(eq(clientSyncQueue.submissionId, a1));
      }
    }
    const [job] = await getDb().select().from(clientSyncQueue).where(eq(clientSyncQueue.submissionId, a1));
    expect(job.attempts).toBe(MAX_ATTEMPTS);
    expect(job.lastError).toBe("unreachable");
    expect(job.nextAttemptAt.getTime()).toBeGreaterThan(Date.now());
    const [projection] = await getDb().select().from(clientProjectView).where(eq(clientProjectView.submissionId, a1));
    expect(projection.syncState).toBe("failed");
    // A dead-lettered job is not claimed again.
    await runSyncQueue({ fetch: down });
    const [stillDead] = await getDb().select().from(clientSyncQueue).where(eq(clientSyncQueue.submissionId, a1));
    expect(stillDead.attempts).toBe(MAX_ATTEMPTS);
  });

  it("never overwrites a newer observation with an older one", async () => {
    await getDb().insert(clientProjectView).values({
      submissionId: a1, clientId: clientA, status: "active", representative: "aneeb",
      sourceVersion: 1_000_000, syncState: "synced", syncedAt: sql`now()`,
    });
    await enqueueSync(clientA, [a1]);
    // A fresh observation always receives the next sequence value, which is far
    // below the seeded version, so it is treated as stale and rejected.
    await runSyncQueue({ fetch: returning({ [a1]: { status: "paused", representative: null } }) });
    const [projection] = await getDb().select().from(clientProjectView).where(eq(clientProjectView.submissionId, a1));
    expect(projection.status).toBe("active");
    expect(projection.representative).toBe("aneeb");
  });

  it("clears a revoked assignment instead of keeping the old representative", async () => {
    await enqueueSync(clientA, [a1]);
    await runSyncQueue({ fetch: returning({ [a1]: { status: "active", representative: "aneeb" } }) });
    await enqueueSync(clientA, [a1]);
    await runSyncQueue({ fetch: returning({ [a1]: { status: null, representative: null } }) });
    const [projection] = await getDb().select().from(clientProjectView).where(eq(clientProjectView.submissionId, a1));
    expect(projection.representative).toBeNull();
    expect(projection.status).toBeNull();
  });

  it("keeps the last good values through an outage and recovers afterwards", async () => {
    await enqueueSync(clientA, [a1]);
    await runSyncQueue({ fetch: returning({ [a1]: { status: "active", representative: "aneeb" } }) });
    const before = await getDb().select().from(clientProjectView).where(eq(clientProjectView.submissionId, a1));

    await enqueueSync(clientA, [a1]);
    await runSyncQueue({ fetch: async () => { throw new KeptUnavailable("down"); } });
    const during = await getDb().select().from(clientProjectView).where(eq(clientProjectView.submissionId, a1));
    expect(during[0].status).toBe("active");
    expect(during[0].representative).toBe("aneeb");
    expect(during[0].syncState).toBe("synced");

    await getDb().update(clientSyncQueue).set({ nextAttemptAt: sql`now()` }).where(eq(clientSyncQueue.submissionId, a1));
    await runSyncQueue({ fetch: returning({ [a1]: { status: "completed", representative: "aneeb" } }) });
    const after = await getDb().select().from(clientProjectView).where(eq(clientProjectView.submissionId, a1));
    expect(after[0].status).toBe("completed");
    expect(after[0].sourceVersion).toBeGreaterThan(before[0].sourceVersion);
    expect((await getDb().select().from(clientSyncQueue).where(eq(clientSyncQueue.submissionId, a1)))).toHaveLength(0);
  });

  it("isolates clients and rejects a projection for another client's submission", async () => {
    await enqueueSync(clientA, [a1]);
    await enqueueSync(clientB, [b1]);
    await runSyncQueue({ fetch: returning({ [a1]: { status: "active", representative: "aneeb" }, [b1]: { status: "active", representative: "aneeb" } }) });
    const rows = await getDb().select().from(clientProjectView).where(inArray(clientProjectView.submissionId, [a1, b1]));
    expect(rows.find((row) => row.submissionId === a1)?.clientId).toBe(clientA);
    expect(rows.find((row) => row.submissionId === b1)?.clientId).toBe(clientB);

    await expect(
      getDb().insert(clientProjectView).values({ submissionId: a1, clientId: clientB, status: "active" }),
    ).rejects.toThrow();
  });

  it("re-arms stale projections for scheduled reconciliation", async () => {
    await getDb().insert(clientProjectView).values({ submissionId: a1, clientId: clientA, status: "active", syncState: "synced", syncedAt: sql`now() - interval '2 hours'` });
    await getDb().insert(clientProjectView).values({ submissionId: a2, clientId: clientA, status: "active", syncState: "synced", syncedAt: sql`now()` });
    const enqueued = await enqueueStale(3600);
    expect(enqueued).toBeGreaterThanOrEqual(1);
    const queue = await getDb().select().from(clientSyncQueue).where(inArray(clientSyncQueue.submissionId, [a1, a2]));
    expect(queue.map((row) => row.submissionId)).toEqual([a1]);
  });

  it("reconciles every submission a client owns", async () => {
    expect(await enqueueClient(clientA)).toBe(2);
    const queue = await getDb().select().from(clientSyncQueue).where(eq(clientSyncQueue.clientId, clientA));
    expect(queue).toHaveLength(2);
  });

  it("re-arms dead-lettered work on a staff retry", async () => {
    await enqueueSync(clientA, [a1]);
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      await runSyncQueue({ fetch: async () => { throw new KeptUnavailable("down"); } });
      await getDb().update(clientSyncQueue).set({ nextAttemptAt: sql`now()` }).where(eq(clientSyncQueue.submissionId, a1));
    }
    expect(await retrySync()).toBe(1);
    const [job] = await getDb().select().from(clientSyncQueue).where(eq(clientSyncQueue.submissionId, a1));
    expect(job.attempts).toBe(0);
    expect(job.lastError).toBeNull();
  });

  it("reports operational health with reason classes only", async () => {
    await enqueueSync(clientA, [a1]);
    await runSyncQueue({ fetch: async () => { throw new KeptUnavailable("down"); } });
    const overview = await syncOverview(10);
    expect(overview.queued).toBeGreaterThanOrEqual(1);
    const entry = overview.recent.find((row) => row.submissionId === a1);
    expect(entry?.reason).toBe("unreachable");
    expect(entry?.reference).toMatch(/^BP-[0-9A-F]{8}$/);
  });

  it("resolves the representative name and profile for the workspace", async () => {
    await getDb().insert(clientProjectView).values({ submissionId: a1, clientId: clientA, status: "active", representative: "aneeb", syncState: "synced", syncedAt: sql`now()` });
    const rows = await getDb().select({ id: submissions.id, createdAt: submissions.createdAt, type: submissions.type, status: submissions.status }).from(submissions).where(eq(submissions.id, a1));
    const [view] = await readRequests(clientA, rows);
    expect(view.representativeName).toBe("Aneeb Iqbal");
    expect(view.representativeProfile).toBe("/team/aneeb");
    expect(view.line.label).toBe("In progress");
    expect(view.sync.fresh).toBe(true);
  });
});
