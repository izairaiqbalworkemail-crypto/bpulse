import { and, eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { projectDocuments } from "@/lib/db/schema";
import { currentClient } from "@/lib/workspace/security";
import { accessibleEngagement } from "@/lib/platform/access";
import { documentResponse } from "@/lib/platform/document-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Authorized download of a client document.
 *
 * The document must be `available` and its project must pass the client access
 * rule. There is no public URL: the bytes are streamed from private storage
 * after both checks, so a copied link does not work for anyone else.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const client = await currentClient();
  if (!client) return new Response("Sign in required.", { status: 401 });

  const { id } = await params;
  if (!UUID.test(id)) return new Response("Not found.", { status: 404 });

  const [document] = await getDb()
    .select()
    .from(projectDocuments)
    .where(
      and(eq(projectDocuments.id, id), eq(projectDocuments.status, "available"))
    )
    .limit(1);
  if (!document) return new Response("Not found.", { status: 404 });

  const engagement = await accessibleEngagement(
    client.id,
    document.engagementId
  );
  if (!engagement) return new Response("Not found.", { status: 404 });

  return documentResponse(
    document,
    new URL(request.url).searchParams.get("preview") === "1"
  );
}
