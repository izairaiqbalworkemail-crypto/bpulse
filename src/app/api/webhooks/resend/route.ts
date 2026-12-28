import { and, eq, isNull, lt, or } from "drizzle-orm";
import { Resend } from "resend";
import { auditLog } from "@/db/schema/ops";
import { getDb } from "@/lib/db";
import { transactionalMail } from "@/lib/db/schema";
import { env } from "@/lib/env";

export async function POST(request:Request) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret || !env.RESEND_API_KEY) return new Response(null,{status:503});
  let event;
  try {
    event = new Resend(env.RESEND_API_KEY).webhooks.verify({
      webhookSecret,payload:await request.text(),
      headers:{id:request.headers.get("svix-id") ?? "",timestamp:request.headers.get("svix-timestamp") ?? "",
        signature:request.headers.get("svix-signature") ?? ""},
    });
  } catch { return new Response(null,{status:401}); }

  if (event.type !== "email.delivered" && event.type !== "email.bounced" &&
      event.type !== "email.failed" && event.type !== "email.suppressed") return new Response(null,{status:204});
  const providerId = event.data.email_id;
  const eventAt = new Date(event.created_at);
  const outcome = event.type === "email.delivered" ? "delivered" : "failed";
  try {
    await getDb().transaction(async tx=>{
      const [changed] = await tx.update(transactionalMail).set({outcome,eventAt}).where(and(
        eq(transactionalMail.providerId,providerId),
        or(isNull(transactionalMail.eventAt),lt(transactionalMail.eventAt,eventAt)),
      )).returning({id:transactionalMail.providerId});
      if (changed) await tx.insert(auditLog).values({
        actor:"system",action:"email."+outcome,target:"intake",
        metadata:outcome === "delivered" ? {verified:true} : {reason:"send_failed"},
      });
    });
    return new Response(null,{status:204});
  } catch { return new Response(null,{status:503}); }
}
