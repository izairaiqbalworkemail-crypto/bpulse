import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";

import { env } from "@/lib/env";
import { getDb } from "@/lib/db";
import { getRedis } from "@/lib/redis";
import { publicEmailReason, readEmailStatus } from "@/lib/ops/email-status";
import { safeDbError } from "@/lib/intake/log-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Operational readiness, privacy-preserving.
 *
 * Reports booleans and one short reason class: no hostnames, no error text, no
 * record counts, no personal data. It exists so the owner can answer "can a
 * customer enquiry reach the studio?" with one request instead of reading the
 * log drain.
 *
 * Every field means what its name says:
 * - `database` is probed.
 * - `redis` is probed.
 * - `emailConfigured` only proves a sending key exists.
 * - `emailDelivered` is true only when a message is recorded as delivered.
 * - `intake` is true when a brief has somewhere durable to land: the database,
 *   or email that has actually been proven to leave the system. A configured
 *   but unproven email key does not count, because that is exactly the state
 *   that lost enquiries before.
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
  emailDelivered: boolean;
  emailReason: string | null;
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
  const email = await readEmailStatus();

  return {
    ok: database && redis && emailConfigured && email.delivered,
    database,
    redis,
    emailConfigured,
    emailDelivered: email.delivered,
    emailReason: publicEmailReason(email.reason),
    intake: database || email.delivered,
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