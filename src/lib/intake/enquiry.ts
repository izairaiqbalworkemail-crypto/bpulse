import { and, eq, sql } from "drizzle-orm";
import { brand } from "@/config/brand";
import { getDb } from "@/lib/db";
import { clientSyncQueue, reads, submissions, workspaceClients } from "@/lib/db/schema";
import { sendMatchEmails, sendReadEmails, sendSubmissionEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { getMatch } from "@/lib/match/store";
import { checkIntakeLimit } from "@/lib/rate-limit";
import { generateRead } from "@/lib/read/generate";
import { digest, emailAddress, issueLink, jsonBody, limited } from "@/lib/workspace/security";
import { validCleanupLink } from "./cleanup";
import { readAttribution } from "./attribution";
import { safeDbError } from "./log-error";
import { resolveOrigin } from "./origin";
import { DELIVERY_KEY, isSubmissionId, readDelivery } from "./receipt";

type Channel = "contact" | "read" | "match-email";
type Fields = Record<string,unknown>;
const prompts: Record<string, string[]> = {
  contact:["build","message"], "project-enquiry":["message"], "mission-builder":["goal"],
  "second-chair":["whatBreaks"], direct:["product","system"], "pulse-check":["build"],
  start:["idea"], rescue:["codeLocation"], work:["build"], about:["build"], careers:["detail"],
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function validateEnquiry(channel: Channel, body: Fields) {
  const fields = channel === "read" ? body.answers : body;
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) return null;
  const input = fields as Fields;
  const email = emailAddress(input.email);
  const requestId = text(body.requestId ?? body.clientId);
  if (!email || !/^[a-zA-Z0-9:_-]{8,128}$/.test(requestId)) return null;
  const cleanup = channel === "contact" && text(body.source) === "vibe-code-cleanup";
  if (cleanup && (text(body.type) !== "project-enquiry" ||
    !validCleanupLink(input.link) || !validCleanupLink(input.codeLocation))) return null;
  if (!Object.entries(input).every(([key,value]) => {
    if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,49}$/.test(key) || key === "constructor") return false;
    if (key === "workspaceConsent") return cleanup && typeof value === "boolean";
    if (typeof value === "string") return value.length <= 12000 && !value.includes("\0");
    if (channel === "read") return false;
    if (key === "origin") return true; // Replaced with published attribution below.
    if (key === "consent") return value === true;
    if (key === "conditions" || key === "constraints")
      return Array.isArray(value) && value.length <= 32 && value.every(item => typeof item === "string" && item.length < 120);
    return value == null || (key === "recommendedPrice" && typeof value === "number");
  })) return null;
  if (text(input.name).length > 140 || text(body.source).length > 100) return null;
  if (channel === "match-email") {
    if (!isSubmissionId(text(body.token))) return null;
    return {type:channel,source:"match-read",email,requestId,payload:{token:text(body.token)} as Fields};
  }
  const type = channel === "read" ? body.source === "read" ? "read" : "check-intake" : text(body.type);
  if (channel === "contact") {
    if (!Object.hasOwn(prompts,type) || !prompts[type].some(key => text(input[key]))) return null;
    if (["mission-builder","project-enquiry"].includes(type) && input.consent !== true) return null;
  } else if (!text(input.name) || !text(input.shipWound)) return null;
  const payload: Fields = {...input, email};
  for (const key of ["website","origin","referral","clientId","requestId","readToken",DELIVERY_KEY]) delete payload[key];
  Object.assign(payload,resolveOrigin(type === "direct" ? {person:body.with} : body.origin));
  if (cleanup) payload.workspaceConsent = input.workspaceConsent === true;
  return {type,source:channel === "read" ? type : text(body.source) || null,email,requestId,payload};
}

class DuplicateConflict extends Error {}
type Enquiry = NonNullable<ReturnType<typeof validateEnquiry>>;

async function file(request: Request, enquiry: Enquiry, channel: Channel) {
  const {type,email,payload,requestId,source} = enquiry;
  const attribution = readAttribution(request,payload.utm_campaign ?? payload.campaign);
  const requestDigest = digest(JSON.stringify([channel,type,source,email,Object.entries(payload).sort(([a],[b])=>a.localeCompare(b))]));
  const read = channel === "read" ? generateRead(payload as Record<string,string>,crypto.randomUUID(),undefined,
    type === "read" ? "read" : "check-intake") : null;
  return getDb().transaction(async tx => {
    let clientId: string | null = null;
    if (type !== "careers" && payload.workspaceConsent !== false) {
      // A first name for the welcome, stored once from the client's own enquiry.
      const displayName = text(payload.name).slice(0, 140) || null;
      const [client] = await tx.insert(workspaceClients).values({email, displayName})
        .onConflictDoUpdate({target:workspaceClients.email,set:{
          email,
          displayName:sql`coalesce(${workspaceClients.displayName},excluded.display_name)`,
        }}).returning({id:workspaceClients.id});
      clientId = client.id;
    }
    const [row] = await tx.insert(submissions).values({
      type,email,requestId,source,clientId,requestDigest,
      payload:read ? {...payload,readToken:read.token} : payload,
      state:text(payload.state) || null, budget:text(payload.budget) || null,timeline:text(payload.timeline) || null,
      landingPath:attribution.landing,referrerHost:attribution.host,campaign:attribution.campaign,
    }).onConflictDoNothing({target:submissions.requestId}).returning({id:submissions.id});
    if (!row) {
      const [previous] = await tx.select({id:submissions.id,payload:submissions.payload}).from(submissions)
        .where(and(eq(submissions.requestId,requestId),eq(submissions.requestDigest,requestDigest)));
      if (!previous) throw new DuplicateConflict();
      return {duplicate:true as const,id:previous.id,previous:previous.payload as Fields};
    }
    // Durable work, written in the same transaction as the filing: a crash can
    // never leave a submission with no reconciliation queued.
    if (clientId) await tx.insert(clientSyncQueue).values({submissionId:row.id,clientId})
      .onConflictDoNothing({target:clientSyncQueue.submissionId});
    if (read) await tx.insert(reads).values({
      token:read.token,createdAt:new Date(read.preparedAt),source:read.source,email,title:read.title,document:read,
    });
    return {duplicate:false as const,id:row.id,clientId,read};
  });
}

function fail(error: string,status: number) {
  return Response.json({ok:false,error,mailto:"mailto:"+env.FOUNDER_EMAIL},{status});
}

export async function acceptEnquiry(request:Request,channel:Channel) {
  const blocked = await limited(request,"intake");
  if (blocked) return blocked;
  const body = await jsonBody(request);
  if (!body) return fail("Invalid body.",400);
  if (body.website) return Response.json({ok:true,id:crypto.randomUUID(),token:crypto.randomUUID()});
  const enquiry = validateEnquiry(channel,body);
  if (!enquiry) return fail("Check your email and complete the required fields.",400);
  const {email,payload,type} = enquiry;
  const perEmail = await checkIntakeLimit("enquiry-email:"+digest(email));
  if (perEmail !== "ok") return fail("Please try again shortly.",perEmail === "limited" ? 429 : 503);

  let saved;
  try {
    if (channel === "match-email") {
      const match = await getMatch(text(payload.token));
      if (!match) return fail("That match is not on file.",404);
      payload.brief = match.description;
    }
    saved = await file(request,enquiry,channel);
  } catch (error) {
    if (error instanceof DuplicateConflict) return fail("This reference has already been used.",409);
    // Never log the payload: safeDbError drops the query parameters.
    console.error("[intake] filing failed:", safeDbError(error));
    return fail("The enquiry could not be filed. Please try again shortly.",503);
  }

  const {id} = saved;
  let flags = {studio:false,visitor:false};
  if (saved.duplicate) {
    flags = readDelivery(saved.previous) ?? flags;
  } else {
    const {clientId,read} = saved;
    try {
      const link = clientId ? await issueLink(clientId) : undefined;
      if (read) {
        const readUrl = brand.url + "/read/" + read.token;
        flags = await sendReadEmails({visitorEmail:email,requestId:id,readUrl,title:read.title,
          payload:{...payload,readUrl},source:read.source,link});
      } else if (channel === "match-email") {
        flags = await sendMatchEmails({visitorEmail:email,requestId:id,token:text(payload.token),
          matchUrl:brand.url + "/match/" + text(payload.token),brief:text(payload.brief),link});
      } else {
        flags = await sendSubmissionEmail({email,requestId:id,payload,type,link});
      }
    } catch { console.error("[intake] notification failed"); }
    try {
      await getDb().update(submissions).set({
        payload:sql`jsonb_set(${submissions.payload},'{__delivery}',${JSON.stringify(flags)}::jsonb)`,
      }).where(eq(submissions.id,id));
    } catch { console.error("[intake] receipt flags unavailable"); }
  }
  const result = {ok:true,id,stored:"database",emailed:flags.studio,visitorEmailed:flags.visitor,duplicate:saved.duplicate};
  if (channel === "read") {
    const token = saved.duplicate ? text(saved.previous.readToken) : saved.read!.token;
    return Response.json({...result,token,url:"/read/"+token});
  }
  if (channel === "match-email") {
    if (!flags.visitor) return fail("Your request was saved, but the email could not be sent. Please contact the studio.",503);
    return Response.json({...result,url:"/match/"+text(payload.token)});
  }
  return Response.json(result);
}
