import { and, eq, inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { projectDocuments } from "@/lib/db/schema";
import { isUuid } from "@/lib/platform/access";
import { documentResponse } from "@/lib/platform/document-content";
import { changeDocumentStatus } from "@/lib/platform/document-management";
import {
  extractClientIp,
  readSessionFromRequest,
  studioNotFound,
} from "@/lib/security/studio-auth";
import { jsonBody, sameOrigin } from "@/lib/workspace/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  if (!readSessionFromRequest(request)) return studioNotFound();
  const { id } = await params;
  if (!isUuid(id)) return studioNotFound();

  const preview = new URL(request.url).searchParams.get("preview") === "1";
  const [row] = await getDb()
    .select()
    .from(projectDocuments)
    .where(
      and(
        eq(projectDocuments.id, id),
        inArray(
          projectDocuments.status,
          preview ? ["available", "quarantined"] : ["available"]
        )
      )
    )
    .limit(1);
  if (!row) return studioNotFound();
  return documentResponse(row, preview);
}

export async function POST(request: Request, { params }: Context) {
  const session = readSessionFromRequest(request);
  if (!session) return studioNotFound();
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const { id } = await params;
  if (!isUuid(id))
    return Response.json(
      { ok: false, error: "Invalid document." },
      { status: 400 }
    );

  const body = (await jsonBody(request, 1024)) as { action?: string } | null;
  if (body?.action !== "clear" && body?.action !== "revoke") {
    return Response.json(
      { ok: false, error: "Unknown action." },
      { status: 400 }
    );
  }
  const status = body.action === "clear" ? "available" : "revoked";
  const result = await changeDocumentStatus(
    id,
    status,
    session.email,
    extractClientIp(request.headers)
  );
  return result.ok
    ? Response.json({ ok: true, status, message: result.message })
    : Response.json(result, { status: 409 });
}
