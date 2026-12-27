import { resolveOrigin } from "@/lib/intake/origin";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { env, hasDeliveryChannel } from "@/lib/env";
import { getDb } from "@/lib/db";
import { submissions } from "@/lib/db/schema";
import { sendSubmissionEmail } from "@/lib/email";
import { saveLocalSubmission } from "@/lib/intake/local-store";
import { resolveIntakeOutcome } from "@/lib/intake/outcome";
import { withDelivery } from "@/lib/intake/receipt";
import { safeDbError } from "@/lib/intake/log-error";
import { readAttribution } from "@/lib/intake/attribution";
import { checkIntakeLimit } from "@/lib/rate-limit";
import { cacheSubmission, getCachedSubmission } from "@/lib/idempotency";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAILTO_FALLBACK = `mailto:${env.FOUNDER_EMAIL}`;

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error, mailto: MAILTO_FALLBACK }, { status });
}

/**
 * Intake always saves. Email is optional until Resend is on.
 * Local dev without Neon writes `.data/submissions.jsonl`.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return fail("invalid body", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("invalid body", 400);

  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true, id: crypto.randomUUID(), stored: "honeypot", emailed: false });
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

  const requestId =
    typeof body.requestId === "string" && body.requestId
      ? body.requestId
      : typeof body.clientId === "string" && body.clientId
        ? body.clientId
        : crypto.randomUUID();

  const attribution = readAttribution(request, body.utm_campaign ?? body.campaign);

  const cached = await getCachedSubmission(requestId);
  if (cached) {
    return NextResponse.json({ ok: true, id: cached, stored: "cache", emailed: false });
  }

  const type = typeof body.type === "string" ? body.type : "unknown";
  if (
    process.env.NODE_ENV === "production" &&
    type === "second-chair" &&
    !hasDeliveryChannel
  ) {
    return fail("Delivery is not configured. The note was not filed.", 503);
  }
  const email = typeof body.email === "string" ? body.email : undefined;
  const budget = typeof body.budget === "string" ? body.budget : undefined;
  const timeline = typeof body.timeline === "string" ? body.timeline : undefined;
  const state = typeof body.state === "string" ? body.state : undefined;
  const payload = { ...body };
  delete payload.website;
  delete payload.origin;
  delete payload.referral;
  const origin = type === "direct" ? { person: body.with } : body.origin;
  Object.assign(payload, resolveOrigin(origin));

  let submissionId = requestId;
  let stored: "database" | "local" = "local";

  if (env.DATABASE_URL) {
    try {
      const db = getDb();
      const [row] = await db
        .insert(submissions)
        .values({
          type,
          source: typeof body.source === "string" ? body.source : null,
          payload,
          email: email ?? null,
          budget: budget ?? null,
          timeline: timeline ?? null,
          state: state ?? null,
          requestId,
          landingPath: attribution.landing,
          referrerHost: attribution.host,
          campaign: attribution.campaign,
        })
        .onConflictDoNothing({ target: submissions.requestId })
        .returning({ id: submissions.id });

      if (row) {
        submissionId = row.id;
        stored = "database";
      } else {
        const existing = await getDb().query.submissions.findFirst({
          where: (s, { eq }) => eq(s.requestId, requestId),
        });
        if (existing) {
          submissionId = existing.id;
          stored = "database";
          await cacheSubmission(requestId, submissionId);
          return NextResponse.json({
            ok: true,
            id: submissionId,
            stored,
            emailed: false,
          });
        }
        submissionId = await saveLocalSubmission({
          id: requestId,
          type,
          source: typeof body.source === "string" ? body.source : null,
          email: email ?? null,
          payload,
          requestId,
        });
      }
    } catch (err) {
      // Drizzle attaches the full parameter list (name, email, brief) to the
      // error, so log only the reason and never the error object itself.
      console.error("[intake] database write failed", {
        message: safeDbError(err),
        cause: err instanceof Error && err.cause ? String(err.cause) : undefined,
      });
      // A serverless disk is wiped between instances, so a local copy is a
      // dev-only convenience. In production the email below is the fallback.
      if (process.env.NODE_ENV !== "production") {
        submissionId = await saveLocalSubmission({
          id: requestId,
          type,
          source: typeof body.source === "string" ? body.source : null,
          email: email ?? null,
          payload,
          requestId,
        });
        stored = "local";
      }
    }
  } else {
    submissionId = await saveLocalSubmission({
      id: requestId,
      type,
      source: typeof body.source === "string" ? body.source : null,
      email: email ?? null,
      payload,
      requestId,
    });
    stored = "local";
  }

  let emailed = false;
  let visitorEmailed = false;
  if (env.RESEND_API_KEY) {
    try {
      const delivery = await sendSubmissionEmail({
        type,
        payload,
        email,
        requestId: submissionId,
      });
      emailed = delivery.studio;
      visitorEmailed = delivery.visitor;
    } catch (err) {
      console.error("[intake] email send failed", {
        message: err instanceof Error ? err.message : "unknown",
      });
    }
  } else {
    console.info("[intake] saved without Resend", { id: submissionId, type, stored });
  }

  if (stored === "database" && env.DATABASE_URL) {
    try {
      await getDb()
        .update(submissions)
        .set({ payload: withDelivery(payload, { studio: emailed, visitor: visitorEmailed }) })
        .where(eq(submissions.id, submissionId));
    } catch (err) {
      console.error("[intake] delivery flags not saved", { message: safeDbError(err) });
    }
  }

  const outcome = resolveIntakeOutcome({ stored, emailed });
  if (!outcome.ok) {
    console.error("[intake] brief not stored anywhere", { id: submissionId, type });
    return fail(
      `The note could not be filed. Please email ${env.FOUNDER_EMAIL} directly.`,
      503,
    );
  }

  await cacheSubmission(requestId, submissionId);
  return NextResponse.json({
    ok: true,
    id: submissionId,
    stored: outcome.stored,
    emailed,
    visitorEmailed,
  });
}
