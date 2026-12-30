import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { effectiveRole, type Role } from "./roles";
export type Transaction = Parameters<
  Parameters<ReturnType<typeof getDb>["transaction"]>[0]
>[0];
export type Fields = {
  roleId: string;
  name: string;
  email: string;
  link: string;
  detail: string;
};
export function safeLink(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}
export function validate(fields: Fields) {
  if (
    !fields.name ||
    fields.name.length > 120 ||
    !fields.roleId ||
    fields.roleId.length > 128
  )
    return "Choose a role and enter your name.";
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email) ||
    fields.email.length > 254
  )
    return "Check your email address.";
  if (fields.link && (fields.link.length > 1024 || !safeLink(fields.link)))
    return "Use an https:// link or leave the link blank.";
  if (!fields.detail || fields.detail.length > 1500)
    return "Introduce yourself in up to 1,500 characters.";
}
export async function createApplicationData(input: Fields) {
  return getDb().transaction(async (tx) => {
    const [role] = await tx.execute<Role>(
      sql`select * from roles where id=${input.roleId} for share`
    );
    if (!role || effectiveRole(role).status !== "open") return false;
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${input.email}, 180047))`
    );
    const [existing] = await tx.execute(
      sql`select id from applications where lower(email)=${input.email} and role_id=${role.id} order by submitted_at desc limit 1`
    );
    if (existing) {
      // The response remains identical. Only the original mailbox can recover access.
      await tx.execute(sql`insert into career_messages(application_id,kind,body)
 select ${existing.id},'access','Here is a fresh link to your existing application.'
 where not exists (select 1 from career_messages where application_id=${existing.id} and kind in ('received','access') and created_at>now()-interval '2 minutes')`);
      return true;
    }
    const id = "app-" + crypto.randomUUID();
    await tx.execute(sql`insert into applications (id,token,role_id,name,email,gate,submitted_at,updated_at,source,introduction,portfolio)
 values (${id},${randomBytes(32).toString("hex")},${role.id},${input.name},${input.email},'0',now(),now(),'careers',${input.detail},${input.link || null})`);
    await tx.execute(
      sql`insert into gate_events values (${crypto.randomUUID()},${id},'0','applied',now(),'Application received')`
    );
    await tx.execute(
      sql`insert into career_messages (application_id,kind,body) values (${id},'received',${"Thank you for applying for " + role.title + ". We’ve saved your application. You can check progress here and return whenever you need."})`
    );
    return true;
  });
}
