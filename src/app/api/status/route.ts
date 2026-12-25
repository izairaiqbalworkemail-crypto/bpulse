import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";

import { env } from "@/lib/env";
import { getDb } from "@/lib/db";
import { getRedis } from "@/lib/redis";
import { safeDbError } from "@/lib/intake/log-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Operational readiness, privacy-preserving.
 *
 * Reports booleans only: no hostnames, no error text, no record counts, no
 * personal data. It exists so the owner can answer "can a customer enquiry
 * reach the studio?" with one request instead of reading the log drain.
 *
 * `emailConfigured` is configuration, not delivery: proving that mail leaves
 * the system needs a real send, which this endpoint never does. `intake` is
 * true when the brief has somewhere durable to land.
 *
 * Probes are cached for 30 seconds so a public caller cannot turn this into a
 * database load.
 */
const TTL_MS = 30_000;

type Status = {
  ok: boolean;
  database: boolean;
  redis: boolean;
  emailConfigured: boolean;
  intake: boolean;
  checkedAt: string;
};

let cached: { at: number; body: Status } | null = null;

async function reachable(check: () => Promise<unknown>): Promise<boolean> {
  try {
    await check();
    return true;
  } catch (error) {
    console.error("[status] probe failed", { message: safeDbError(error) });
    return false;
  }
}

async function probe(): Promise<Status> {
  const database = await reachable(async () => {
    await getDb().execute(sql`select 1`);
  });

  const redis = await reachable(async () => {
    const client = getRedis();
    if (!client) throw new Error("no redis client configured");
    await client.ping();
  });

  const emailConfigured = Boolean(env.RESEND_API_KEY);

  return {
    ok: database && redis && emailConfigured,
    database,
    redis,
    emailConfigured,
    intake: database || emailConfigured,
    checkedAt: new Date().toISOString(),
  };
}

export async function GET() {
  if (!cached || Date.now() - cached.at > TTL_MS) {
    cached = { at: Date.now(), body: await probe() };
  }
  return NextResponse.json(cached.body, {
    headers: { "cache-control": "no-store" },
  });
}