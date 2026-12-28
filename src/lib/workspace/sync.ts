import { customerAddress } from "@/lib/platform/record-scope";
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientProjectView,
  clientSyncQueue,
  submissions,
  workspaceClients,
} from "@/lib/db/schema";
import {
  fetchKeptEnquiries,
  KeptRejected,
  KeptUnavailable,
  type KeptEnquiry,
} from "./kept";
import { reference } from "./projection";

/** Bounded retries: after this many attempts a job dead-letters to the admin desk. */
export const MAX_ATTEMPTS = 5;
/** Kept accepts at most 20 ids per call (envelope cap). */
const BATCH = 20;
const LEASE = sql`now() + interval '5 minutes'`;

export type SyncReport = {
  claimed: number;
  synced: number;
  failed: number;
  clients: number;
};

export type SyncFetcher = (
  client: { id: string; email: string },
  ids: string[],
) => Promise<Map<string, KeptEnquiry>>;

function reasonOf(error: unknown): string {
  if (error instanceof KeptRejected) return "rejected";
  if (error instanceof KeptUnavailable) return "unreachable";
  return "error";
}

/**
 * Durable, idempotent enqueue. The queue primary key is the idempotency key, so
 * enqueueing a submission that is already pending is a no-op.
 */
export async function enqueueSync(clientId: string, submissionIds: string[]): Promise<number> {
  const unique = [...new Set(submissionIds)];
  if (!unique.length) return 0;
  const inserted = await getDb()
    .insert(clientSyncQueue)
    .values(unique.map((submissionId) => ({ submissionId, clientId })))
    .onConflictDoNothing({ target: clientSyncQueue.submissionId })
    .returning({ id: clientSyncQueue.submissionId });
  return inserted.length;
}

/** Reconcile everything a client owns — the recovery path for missed events. */
export async function enqueueClient(clientId: string): Promise<number> {
  const rows = await getDb()
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.clientId, clientId));
  return enqueueSync(clientId, rows.map((row) => row.id));
}

/**
 * Re-arm every submission with no projection or a projection older than
 * `ageSeconds`. This is how a scheduled reconciliation catches a status change
 * that happened while nothing was listening.
 */
export async function enqueueStale(ageSeconds = 3600, limit = 500): Promise<number> {
  const rows = await getDb()
    .select({ id: submissions.id, clientId: submissions.clientId })
    .from(submissions)
    .leftJoin(clientProjectView, eq(clientProjectView.submissionId, submissions.id))
    .where(
      and(
        isNotNull(submissions.clientId),
        customerAddress(submissions.email),
        or(
          isNull(clientProjectView.syncedAt),
          lt(clientProjectView.syncedAt, sql`now() - make_interval(secs => ${ageSeconds})`),
        ),
      ),
    )
    .limit(limit);

  const grouped = new Map<string, string[]>();
  for (const row of rows) {
    if (!row.clientId) continue;
    const list = grouped.get(row.clientId) ?? [];
    list.push(row.id);
    grouped.set(row.clientId, list);
  }
  let total = 0;
  for (const [clientId, ids] of grouped) total += await enqueueSync(clientId, ids);
  return total;
}

/**
 * Claim and process due work. Claiming leases each job for five minutes so a
 * second worker cannot pick it up, then groups by client so one Kept call
 * covers a whole client rather than one per enquiry.
 */
export async function runSyncQueue(options?: {
  limit?: number;
  fetch?: SyncFetcher;
}): Promise<SyncReport> {
  const limit = Math.max(1, Math.min(200, options?.limit ?? 50));
  const fetch: SyncFetcher = options?.fetch ?? fetchKeptEnquiries;

  const claimed = await getDb().transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(clientSyncQueue)
      .where(and(
        lte(clientSyncQueue.nextAttemptAt, sql`now()`),
        lt(clientSyncQueue.attempts, MAX_ATTEMPTS),
        inArray(clientSyncQueue.clientId, tx.select({ id: workspaceClients.id }).from(workspaceClients)
          .where(customerAddress(workspaceClients.email))),
      ))
      .orderBy(asc(clientSyncQueue.nextAttemptAt))
      .limit(limit)
      .for("update", { skipLocked: true });
    if (!rows.length) return [];
    await tx
      .update(clientSyncQueue)
      .set({ nextAttemptAt: LEASE, lastAttemptAt: sql`now()` })
      .where(inArray(clientSyncQueue.submissionId, rows.map((row) => row.submissionId)));
    return rows;
  });

  const report: SyncReport = { claimed: claimed.length, synced: 0, failed: 0, clients: 0 };
  if (!claimed.length) return report;

  const grouped = new Map<string, typeof claimed>();
  for (const job of claimed) {
    const list = grouped.get(job.clientId) ?? [];
    list.push(job);
    grouped.set(job.clientId, list);
  }

  const clients = await getDb()
    .select({ id: workspaceClients.id, email: workspaceClients.email })
    .from(workspaceClients)
    .where(inArray(workspaceClients.id, [...grouped.keys()]));
  const emails = new Map(clients.map((row) => [row.id, row.email]));
  report.clients = grouped.size;

  for (const [clientId, jobs] of grouped) {
    const email = emails.get(clientId);
    if (!email) {
      await failJobs(jobs, "unreachable");
      report.failed += jobs.length;
      continue;
    }

    const ids = jobs.map((job) => job.submissionId);
    let observed: Map<string, KeptEnquiry>;
    try {
      observed = new Map();
      for (let index = 0; index < ids.length; index += BATCH) {
        const page = await fetch({ id: clientId, email }, ids.slice(index, index + BATCH));
        for (const [id, value] of page) observed.set(id, value);
      }
    } catch (error) {
      const reason = reasonOf(error);
      await failJobs(jobs, reason);
      report.failed += jobs.length;
      console.warn("[sync] reconciliation deferred", {
        reason,
        jobs: jobs.length,
      });
      continue;
    }

    const applied = await applyObservations(clientId, observed);
    report.synced += applied;
    const observedIds = [...observed.keys()];
    if (observedIds.length) {
      await getDb()
        .delete(clientSyncQueue)
        .where(inArray(clientSyncQueue.submissionId, observedIds));
    }
    // An id Kept did not return keeps its lease and retries after it expires.
    report.failed += ids.length - applied;
  }

  return report;
}

/**
 * Write a successful observation. The version guard is the ordering mechanism:
 * a stale observation may never overwrite a newer one. A null status or
 * representative is a truthful observation (unbound or revoked), so it is
 * stored as null rather than keeping the previous value.
 */
async function applyObservations(
  clientId: string,
  observed: Map<string, KeptEnquiry>,
): Promise<number> {
  let applied = 0;
  for (const [submissionId, value] of observed) {
    const written = await getDb()
      .insert(clientProjectView)
      .values({
        submissionId,
        clientId,
        status: value.status,
        representative: value.representative,
        sourceVersion: sql`nextval('client_project_view_version')`,
        syncState: "synced",
        syncedAt: sql`now()`,
      })
      .onConflictDoUpdate({
        target: clientProjectView.submissionId,
        set: {
          status: value.status,
          representative: value.representative,
          sourceVersion: sql`excluded.source_version`,
          syncState: "synced",
          syncedAt: sql`now()`,
          updatedAt: sql`now()`,
        },
        setWhere: sql`excluded.source_version >= ${clientProjectView.sourceVersion}`,
      })
      .returning({ id: clientProjectView.submissionId });
    if (written.length) applied += 1;
  }
  return applied;
}

/**
 * Back off a failed batch. The projection keeps its last good values and is
 * marked `failed` only once the bounded retries are exhausted, so a client
 * never loses a known status just because Kept is down.
 */
async function failJobs(jobs: typeof clientSyncQueue.$inferSelect[], reason: string): Promise<void> {
  const db = getDb();
  for (const job of jobs) {
    const attempts = job.attempts + 1;
    const delay = Math.min(60 * 2 ** attempts, 3600);
    await db
      .update(clientSyncQueue)
      .set({
        attempts,
        lastError: reason,
        lastAttemptAt: sql`now()`,
        nextAttemptAt: sql`now() + make_interval(secs => ${delay})`,
      })
      .where(eq(clientSyncQueue.submissionId, job.submissionId));

    if (attempts >= MAX_ATTEMPTS) {
      await db
        .insert(clientProjectView)
        .values({ submissionId: job.submissionId, clientId: job.clientId, syncState: "failed" })
        .onConflictDoUpdate({
          target: clientProjectView.submissionId,
          set: { syncState: "failed", updatedAt: sql`now()` },
        });
    }
  }
}

/** Re-arm dead-lettered jobs so a staff action can recover them. */
export async function retrySync(): Promise<number> {
  const updated = await getDb()
    .update(clientSyncQueue)
    .set({ attempts: 0, nextAttemptAt: sql`now()`, lastError: null })
    .where(gte(clientSyncQueue.attempts, MAX_ATTEMPTS))
    .returning({ id: clientSyncQueue.submissionId });
  return updated.length;
}

export type SyncFailure = {
  submissionId: string;
  reference: string;
  attempts: number;
  reason: string | null;
  nextAttemptAt: string;
};

/** Operational visibility for the admin desk. Reason classes only, never payloads. */
export async function syncOverview(limit = 25): Promise<{
  queued: number;
  failed: number;
  recent: SyncFailure[];
}> {
  const db = getDb();
  const [queued] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(clientSyncQueue);
  const [failed] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(clientProjectView)
    .where(eq(clientProjectView.syncState, "failed"));
  const recent = await db
    .select({
      submissionId: clientSyncQueue.submissionId,
      attempts: clientSyncQueue.attempts,
      reason: clientSyncQueue.lastError,
      nextAttemptAt: clientSyncQueue.nextAttemptAt,
    })
    .from(clientSyncQueue)
    .where(isNotNull(clientSyncQueue.lastError))
    .orderBy(desc(clientSyncQueue.lastAttemptAt))
    .limit(limit);

  return {
    queued: queued?.n ?? 0,
    failed: failed?.n ?? 0,
    recent: recent.map((row) => ({
      submissionId: row.submissionId,
      reference: reference(row.submissionId),
      attempts: row.attempts,
      reason: row.reason,
      nextAttemptAt: row.nextAttemptAt.toISOString(),
    })),
  };
}
