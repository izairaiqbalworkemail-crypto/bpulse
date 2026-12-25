import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { getDb } from "@/lib/db";
import { findLocalSubmission } from "@/lib/intake/local-store";
import { claimConversion } from "@/lib/conversion";
import { safeDbError } from "@/lib/intake/log-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Claim the single Google Ads conversion for a real submission.
 *
 * The id must exist in the submissions table, so a visitor cannot mint a
 * conversion by calling this with a random UUID. The claim itself is
 * single-use, so a refresh or a second tab returns `first: false`.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "invalid" }, { status: 400 });
  }

  const id =
    body && typeof body === "object" && "id" in body && typeof body.id === "string"
      ? body.id
      : "";
  if (!UUID.test(id)) {
    return NextResponse.json({ ok: false, reason: "invalid" }, { status: 400 });
  }

  let exists = false;
  if (env.DATABASE_URL) {
    try {
      const row = await getDb().query.submissions.findFirst({
        where: (table, { eq }) => eq(table.id, id),
        columns: { id: true },
      });
      exists = Boolean(row);
    } catch (error) {
      console.error("[conversion] submission lookup failed", {
        message: safeDbError(error),
        cause: error instanceof Error && error.cause ? String(error.cause) : null,
      });
      return NextResponse.json(
        { ok: false, reason: "unavailable" },
        { status: 503 },
      );
    }
  } else {
    exists = await findLocalSubmission(id);
  }

  if (!exists) {
    return NextResponse.json({ ok: false, reason: "unknown" });
  }

  const first = await claimConversion(id);
  return NextResponse.json({ ok: true, first });
}