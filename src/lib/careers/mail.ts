import { createHash, createHmac } from "node:crypto";
import { sql } from "drizzle-orm";
import { after } from "next/server";
import { Resend } from "resend";
import { brand } from "@/config/brand";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { emailFrame, emailAction, escapeHtml } from "@/lib/email-template";
import type { Transaction } from "./intake";

const subjects: Record<string, string> = {
  received: "We’ve saved your application",
  access: "Your private application link",
  invite: "Your written diagnostic is ready",
  reminder: "A reminder about your diagnostic",
  submitted: "We’ve received your assessment",
  interview: "Your interview invitation",
  reschedule: "Your interview time has changed",
  sample: "Your paid work sample",
  offer: "An offer for you to review",
  reject: "A decision on your application",
  withdraw: "Your withdrawal is confirmed",
  onboarding: "Your first week at Breakthrough Pulse",
  accepted: "Thank you for accepting",
  message: "A message from the hiring team",
};
export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export async function queue(
  tx: Transaction,
  id: string,
  kind: string,
  body: string
) {
  await tx.execute(
    sql`insert into career_messages(application_id,kind,body) values (${id},${kind},${body})`
  );
}
export function notify() {
  after(async () => {
    try {
      await drainMail(4);
    } catch {
      console.error("[careers] mail queue unavailable");
    }
  });
}
type Job = {
  id: string;
  email: string;
  kind: string;
  body: string;
  attempts: number;
};
async function deliver(job: Job) {
  const db = getDb();
  try {
    const secret = process.env.STUDIO_AUTH_SECRET;
    if (!secret || !env.RESEND_API_KEY) throw new Error();
    // Stable across worker retries. Only the digest is stored. Fragments never hit HTTP access logs.
    const code = createHmac("sha256", secret)
      .update("career-access-v1:" + job.id)
      .digest("hex");
    const link = brand.url + "/careers/application#verify=" + code;
    await db.execute(
      sql`update career_messages set access_digest=${digest(code)},expires_at=coalesce(expires_at, now()+interval '15 minutes') where id=${job.id} and state='sending'`
    );
    const subject = subjects[job.kind] || subjects.message;
    const body =
      job.kind === "received" || job.kind === "access"
        ? job.body
        : "There’s an update in your private application. Sign in to read the details and see any next steps.";
    const result = await new Resend(env.RESEND_API_KEY).emails.send(
      {
        from: env.RESEND_FROM,
        to: job.email,
        replyTo: "hr@bpulse.dev",
        subject,
        html: emailFrame(
          "<p>" +
            escapeHtml(body) +
            "</p>" +
            emailAction(link, "Open my application") +
            "<p>This link works once for 15 minutes. You can request a fresh link at bpulse.dev/careers/application.</p>",
          { section: "Careers", preview: subject }
        ),
        text:
          body +
          "\n\nOpen your application within 15 minutes. This link works once.\n" +
          link,
      },
      { idempotencyKey: "careers-" + job.id }
    );
    const provider = result.data?.id;
    if (result.error || !provider) throw new Error();
    await db.transaction(async (tx) => {
      await tx.execute(
        sql`insert into transactional_mail(provider_id) values(${provider}) on conflict do nothing`
      );
      await tx.execute(
        sql`update career_messages set provider_id=${provider},state='accepted' where id=${job.id}`
      );
    });
  } catch {
    await db.execute(sql`update career_messages set state=case when attempts>=4 then 'failed' else 'queued' end,
 available_at=now()+interval '30 seconds'*attempts where id=${job.id} and state='sending' and attempts=${job.attempts}`);
  }
}
export async function drainMail(limit = 20) {
  const db = getDb();
  await db.execute(sql`update career_messages set state='failed' where id in (
 select id from career_messages where state='sending' and attempts>=4 and available_at<=now() limit 40 for update skip locked)`);
  const jobs = await db.execute<Job>(sql`with batch as (
 select id from career_messages where state in ('queued','sending') and attempts<4 and available_at<=now()
 order by available_at limit ${Math.min(40, limit)} for update skip locked)
 update career_messages m set state='sending',available_at=now()+interval '2 minutes',attempts=attempts+1
 from applications a,batch where m.id=batch.id and a.id=m.application_id
 returning m.id,m.kind,m.body,m.attempts,a.email`);
  for (let i = 0; i < jobs.length; i += 4)
    await Promise.all(jobs.slice(i, i + 4).map(deliver));
  return jobs.length;
}
