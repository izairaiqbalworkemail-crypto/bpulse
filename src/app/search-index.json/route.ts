import { buildSearchIndex } from "@/content/knowledge";

/**
 * The site search index, generated once at build time from the public
 * knowledge model. The search dialog fetches it on first open, so the index
 * never enters the client bundle.
 */
export const dynamic = "force-static";

export function GET() {
  return Response.json(buildSearchIndex());
}
