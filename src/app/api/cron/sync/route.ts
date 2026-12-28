import { enqueueStale, runSyncQueue } from "@/lib/workspace/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Scheduled reconciliation. Vercel Cron calls this with
 * `Authorization: Bearer $CRON_SECRET`; the secret is never in source. It
 * re-arms stale projections, then processes the durable queue. A client page
 * load never calls this — the workspace reads only the local projection.
 */
async function reconcile(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const enqueued = await enqueueStale();
  const report = await runSyncQueue({ limit: 200 });
  return Response.json(
    { ok: true, enqueued, ...report },
    { headers: { "cache-control": "no-store" } },
  );
}

export const GET = reconcile;
export const POST = reconcile;
