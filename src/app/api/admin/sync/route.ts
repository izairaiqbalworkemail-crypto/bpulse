import { NextResponse } from "next/server";

import { readSessionFromRequest, studioNotFound } from "@/lib/security/studio-auth";
import { enqueueClient, enqueueStale, retrySync, runSyncQueue } from "@/lib/workspace/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Staff-only sync recovery. `reconcile` re-arms work and processes it now;
 * `retry` re-arms dead-lettered jobs. Both require a studio session, and the
 * clientId is only ever used to scope a single client's reconciliation.
 */
export async function POST(request: Request) {
  const session = readSessionFromRequest(request);
  if (!session) return studioNotFound();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body." }, { status: 400 });
  }

  if (body.action === "retry") {
    const rearmed = await retrySync();
    return NextResponse.json({ ok: true, rearmed });
  }

  if (body.action === "reconcile") {
    const clientId =
      typeof body.clientId === "string" && /^[0-9a-f-]{36}$/i.test(body.clientId)
        ? body.clientId
        : null;
    const enqueued = clientId ? await enqueueClient(clientId) : await enqueueStale(0);
    const report = await runSyncQueue({ limit: 200 });
    return NextResponse.json({ ok: true, enqueued, ...report });
  }

  return NextResponse.json({ ok: false, error: "Unknown action." }, { status: 400 });
}
