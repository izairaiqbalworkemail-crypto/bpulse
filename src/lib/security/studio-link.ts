import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { verifyMagicLinkToken } from "./studio-auth";

export async function redeemStaffLink(token: string) {
  const payload = verifyMagicLinkToken(token);
  if (!payload) return null;
  const digest = createHash("sha256").update(token).digest("hex");
  return getDb().transaction(async (tx) => {
    await tx.execute(
      sql`delete from studio_link_uses where expires_at <= now()`
    );
    const rows = await tx.execute(sql`
      insert into studio_link_uses(digest, expires_at)
      select ${digest}, to_timestamp(${payload.exp})
      where to_timestamp(${payload.exp}) > now()
      on conflict do nothing returning digest`);
    return rows.length === 1 ? payload : null;
  });
}
