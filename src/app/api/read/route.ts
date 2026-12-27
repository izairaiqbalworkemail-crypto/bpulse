import { resolveOrigin } from "@/lib/intake/origin";
import { NextResponse } from "next/server";
import { env, hasDeliveryChannel } from "@/lib/env";
import { generateRead } from "@/lib/read/generate";
import { saveRead } from "@/lib/read/store";
import { sendReadEmails } from "@/lib/email";
import { saveLocalSubmission } from "@/lib/intake/local-store";
import { safeDbError } from "@/lib/intake/log-error";
import { cacheSubmission, getCachedSubmission } from "@/lib/idempotency";
import { submissions } from "@/lib/db/schema";
import { getDb } from "@/lib/db";
import { checkIntakeLimit } from "@/lib/rate-limit";
import { brand } from "@/config/brand";
import { publicSendFailure } from "@/lib/ops/email-status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAILTO_FALLBACK = `mailto:${env.FOUNDER_EMAIL}`;
const isProduction = process.env.NODE_ENV === "production";

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error, mailto: MAILTO_FALLBACK }, { status });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return fail("invalid body", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("invalid body", 400);

  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true, token: crypto.randomUUID() });
  }

  if (isProduction && !hasDeliveryChannel) {
    return fail("Delivery is not configured. The read was not filed.", 503);
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  const limit = await checkIntakeLimit(ip);
  if (limit === "unavailable") {
    return fail("The enquiry desk is briefly unavailable. Try again shortly.", 503);
  }
  if (limit === "limited") {
    return fail("too many requests, try again shortly", 429);
  }

  const answers =
    body.answers && typeof body.answers === "object"
      ? (body.answers as Record<string, string>)
      : {};
  const email = answers.email?.trim();
  const name = answers.name?.trim();
  const shipWound = answers.shipWound?.trim();
  if (!email || !name || !shipWound) {
    return fail("The read needs the stuck part, a name, and an email.", 400);
  }

  const token = crypto.randomUUID();
  const requestId =
    typeof body.requestId === "string" && body.requestId
      ? body.requestId
      : token;
  const source = body.source === "read" ? "read" : "check-intake";

  // A retry after a lost response must not write a second read or email twice.
  const cached = await getCachedSubmission(requestId);
  if (cached) {
    return NextResponse.json({
      ok: true,
      token: cached,
      url: `/read/${cached}`,
      duplicate: true,
    });
  }

  const read = generateRead(answers, token, undefined, source);
  const intake = { ...answers };
  delete intake.origin;
  delete intake.referral;
  const payload = { ...intake, ...resolveOrigin(body.origin) };
  const readUrl = `${brand.url}/read/${token}`;

  try {
    await saveRead(read);
  } catch {
    return fail("The read did not save.", 500);
  }

  if (env.DATABASE_URL) {
    try {
      await getDb()
        .insert(submissions)
        .values({
          type: source,
          source,
          payload: { ...payload, readToken: token },
          email,
          requestId,
        })
        .onConflictDoNothing({ target: submissions.requestId });
    } catch (err) {
      console.error("[read] submission record failed", {
        message: safeDbError(err),
      });
      if (process.env.NODE_ENV !== "production") {
        await saveLocalSubmission({
          id: requestId,
          type: source,
          source,
          email,
          payload: { ...payload, readToken: token },
          requestId,
        });
      }
    }
  } else {
    await saveLocalSubmission({
      id: requestId,
      type: source,
      source,
      email,
      payload: { ...payload, readToken: token },
      requestId,
    });
  }

  if (isProduction) {
    try {
      await sendReadEmails({
        visitorEmail: email,
        requestId,
        readUrl,
        title: read.title,
        payload: { ...payload, readUrl },
        source,
      });
    } catch (error) {
      console.error("[read] email failed", {
        message: error instanceof Error ? error.message : "unknown",
      });
      return fail(publicSendFailure(), 503);
    }
  } else if (env.RESEND_API_KEY) {
    try {
      await sendReadEmails({
        visitorEmail: email,
        requestId,
        readUrl,
        title: read.title,
        payload: { ...payload, readUrl },
        source,
      });
    } catch (error) {
      console.error("[read] email failed; the read is still filed", error);
    }
  }

  await cacheSubmission(requestId, token);
  return NextResponse.json({ ok: true, token, url: `/read/${token}` });
}
