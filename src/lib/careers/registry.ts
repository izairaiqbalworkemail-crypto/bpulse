import { cache } from "react";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { listRoles } from "./store";
import { effectiveRole, rolePath, type Role } from "./roles";
export const listOpenings = cache(async () => {
  const rows: Role[] =
    !env.DATABASE_URL && process.env.NODE_ENV !== "production"
      ? listRoles().map((role) => ({ ...role, profile: {} }))
      : await getDb().execute<Role>(
          sql`select id,title,pod,location,band,status,summary,coalesce(to_jsonb(roles)->'profile','{}'::jsonb) profile from roles order by title`
        );
  return rows
    .map((role) => effectiveRole(role))
    .sort((a, b) => Number(b.status === "open") - Number(a.status === "open"));
});
export async function findOpening(slug: string) {
  return (await listOpenings()).find(
    (r) => rolePath(r) === "/careers/" + encodeURIComponent(slug)
  );
}
