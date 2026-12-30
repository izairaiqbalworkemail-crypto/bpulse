import { sql } from "drizzle-orm";
import { auditLog } from "@/db/schema/ops";
import type { DiagnosticPayloadInput } from "./store";
import type { Transaction } from "./intake";
import { getDb } from "@/lib/db";

export type Application = {
  id: string;
  role_id: string;
  name: string;
  email: string;
  gate: string;
  state: string;
  submitted_at: string;
  updated_at: string;
  introduction: string | null;
  portfolio: string | null;
  assignee: string | null;
  interview_at: string | null;
  privacy_request: string | null;
  sample: {
    brief: string;
    fee: string;
    work?: string;
    payment?: string;
    blind?: string;
  } | null;
  offer: {
    terms: string;
    start: string;
    owner: string;
    accepted?: string;
  } | null;
  onboarding: Record<string, string> | null;
};
export type Diagnostic = {
  within_window: boolean;
  id: string;
  variant: string;
  opened_at: string | null;
  due_at: string | null;
  submitted_at: string | null;
  draft: DiagnosticPayloadInput | null;
  payload: DiagnosticPayloadInput | null;
  scores: Record<string, number> | null;
};
export const stageNames = [
  "Written diagnostic",
  "Technical interview",
  "Paid work sample",
  "Independent review",
  "Supervised client work",
];
export const states: Record<string, string> = {
  withdrawn: "Withdrawn",
  rejected: "Application closed",
  offered: "Offer ready",
  accepted: "Offer accepted",
};
export function date(value: string) {
  return (
    new Date(value).toLocaleString("en-GB", {
      timeZone: "UTC",
      dateStyle: "medium",
      timeStyle: "short",
    }) + " UTC"
  );
}
export async function record(
  tx: Transaction,
  id: string,
  gate: string,
  actor: string,
  action: string,
  note = "",
  visible = false
) {
  await tx
    .insert(auditLog)
    .values({ actor, action: "careers." + action, target: id });
  if (visible)
    await tx.execute(sql`insert into gate_events(id,application_id,gate,outcome,occurred_at,note_internal)
 values (${crypto.randomUUID()},${id},${gate},${action},now(),${note})`);
  await tx.execute(
    sql`update applications set updated_at=now() where id=${id}`
  );
}
export async function latestDiagnostic(
  id: string,
  db: Transaction | ReturnType<typeof getDb> = getDb()
) {
  const [diag] = await db.execute<Diagnostic>(
    sql`select id,variant,opened_at,due_at,due_at>now() within_window,submitted_at,draft,payload,scores from diagnostics where application_id=${id} order by opened_at desc nulls first,id desc limit 1`
  );
  return diag;
}
export async function readApplication(id: string) {
  const [row] = await getDb().execute<Application & { title: string }>(sql`
 select a.id,a.role_id,a.name,a.email,a.gate,a.state,a.submitted_at,a.updated_at,a.assignee,a.interview_at,a.sample,a.offer,a.onboarding,a.privacy_request,
 coalesce(a.introduction,s.payload->>'detail') introduction,coalesce(a.portfolio,s.payload->>'link') portfolio, r.title
 from applications a left join roles r on a.role_id=r.id left join submissions s on s.request_id='careers-apply:'||a.id where a.id=${id}`);
  return row;
}
export async function locked(tx: Transaction, id: string) {
  const [app] = await tx.execute<Application>(
    sql`select id,role_id,name,email,gate,state,submitted_at,updated_at,assignee,interview_at,sample,offer,onboarding,privacy_request from applications where id=${id} for update`
  );
  return app;
}
export class Invalid extends Error {}
export function ensure(
  ok: unknown,
  message = "This step is unavailable. Refresh and check your current stage."
): asserts ok {
  if (!ok) throw new Invalid(message);
}
