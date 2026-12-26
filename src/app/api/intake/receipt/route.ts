import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { getDb } from "@/lib/db";
import { findLocalSubmissionRecord } from "@/lib/intake/local-store";
import { isSubmissionId, receiptFromRow } from "@/lib/intake/receipt";
import { safeDbError } from "@/lib/intake/log-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Confirms a thank-you id is a real filing. Returns no personal data.
 */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!isSubmissionId(id)) {
    return NextResponse.json({ ok: false, reason: "invalid" }, { status: 400 });
  }

  if (env.DATABASE_URL) {
    try {
      const row = await getDb().query.submissions.findFirst({
        where: (table, { eq }) => eq(table.id, id),
        columns: { id: true, createdAt: true, email: true, payload: true, type: true },
      });
      if (!row) {
        return NextResponse.json({ ok: false, reason: "unknown" }, { status: 404 });
      }
      return NextResponse.json(receiptFromRow(row), {
        headers: { "cache-control": "no-store" },
      });
    } catch (error) {
      console.error("[receipt] lookup failed", { message: safeDbError(error) });
      return NextResponse.json({ ok: false, reason: "unavailable" }, { status: 503 });
    }
  }

  const local = await findLocalSubmissionRecord(id);
  if (!local) {
    return NextResponse.json({ ok: false, reason: "unknown" }, { status: 404 });
  }
  return NextResponse.json(
    receiptFromRow({
      id: local.id,
      createdAt: local.savedAt,
      email: local.email,
      payload: local.payload,
      type: local.type,
    }),
    { headers: { "cache-control": "no-store" } },
  );
}
