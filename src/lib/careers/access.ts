import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { digest, queue } from "./mail";
const secure = process.env.NODE_ENV === "production";
const name = secure ? "__Host-bpulse-candidate" : "bpulse-candidate-dev";
export async function candidateSession() {
  const value = (await cookies()).get(name)?.value;
  if (!value) return null;
  const [row] = await getDb().execute<{ id: string }>(
    sql`select application_id id from career_sessions where digest=${digest(value)} and expires_at>now()`
  );
  return row?.id ?? null;
}
export async function signOut() {
  const store = await cookies(),
    value = store.get(name)?.value;
  if (value)
    await getDb().execute(
      sql`delete from career_sessions where digest=${digest(value)}`
    );
  store.delete(name);
}
export async function redeem(code: string) {
  if (!/^[0-9a-f]{64}$/.test(code)) return false;
  const value = randomBytes(32).toString("hex");
  const ok = await getDb().transaction(async (tx) => {
    const [row] = await tx.execute<{
      id: string;
    }>(sql`update career_messages set used_at=now() where access_digest=${digest(code)}
 and used_at is null and expires_at>now() returning application_id id`);
    if (!row) return false;
    await tx.execute(
      sql`insert into career_sessions values (${digest(value)},${row.id},now()+interval '1 hour')`
    );
    return true;
  });
  if (ok)
    (await cookies()).set(name, value, {
      httpOnly: true,
      path: "/",
      sameSite: "strict",
      secure,
      maxAge: 3600,
    });
  return ok;
}
export async function recover(email: string, reference: string) {
  await getDb().transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${email}, 180047))`
    );
    const matches = await tx.execute<{
      id: string;
    }>(sql`select id from applications a where lower(email)=${email}
 and (${reference}='' or id=${reference})
 and not exists (select 1 from career_messages m where m.application_id=a.id and kind='access' and created_at>now()-interval '2 minutes')
 order by submitted_at desc limit 5`);
    for (const a of matches)
      await queue(
        tx,
        a.id,
        "access",
        "Use this private link to view application " +
          a.id +
          ". If you didn’t ask for it, you can ignore this email."
      );
  });
}
export function allowedPost(req: Request) {
  return (
    req.headers.get("content-type")?.split(";")[0] === "application/json" &&
    (!req.headers.has("sec-fetch-site") ||
      req.headers.get("sec-fetch-site") === "same-origin") &&
    (!req.headers.has("origin") ||
      URL.parse(req.headers.get("origin") || "")?.host ===
        req.headers.get("host"))
  );
}
