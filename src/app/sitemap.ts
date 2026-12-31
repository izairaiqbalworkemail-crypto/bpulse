import type { MetadataRoute } from "next";
import { listOpenings } from "@/lib/careers/registry";
import { rolePath } from "@/lib/careers/roles";
export const dynamic="force-dynamic";
import { brand } from "@/config/brand";
import { projects } from "@/content/projects";
import { capabilities } from "@/content/capabilities";
import { missions } from "@/content/missions";
import { specialists } from "@/content/specialists";
import { publicDocuments } from "@/content/documents";
import { publishedIndustries, publishedTechnologies } from "@/content/knowledge";
import { guides } from "@/content/guides";
import { products } from "@/content/products";
import {
  CONTENT_UPDATED,
  canonicalUrl,
  isDisallowed,
  socialImagePath,
  staticPublicRoutes,
} from "@/lib/seo";

/**
 * The date a page's own content last changed. A `lastmod` that moves on every
 * deploy is ignored, so each route carries the date it was actually edited.
 * Anything not listed here uses `CONTENT_UPDATED`, the date of the last
 * site-wide content pass.
 */
const pageUpdated: Record<string, string> = {
  "/careers": "2026-12-31",
  "/": "2026-12-30",
  "/services": "2026-12-30",
  "/vibe-code-cleanup": "2026-12-30",
  "/match": "2026-12-30",
  "/missions/ship-the-last-twenty": "2026-12-30",
  "/tools/build-vs-buy": "2026-12-25",
  "/tools/mvp-cost": "2026-12-24",
  "/guides": "2026-12-31",
  "/missions": "2026-12-24",
  "/check": "2026-12-24",
  "/pricing": "2026-12-30",
  "/start": "2026-12-24",
  "/direct": "2026-12-24",
  "/legal": "2026-12-24",
  "/legal/data": "2026-12-24",
  "/industries": "2026-12-24",
  "/technologies": "2026-12-24",
  "/work": "2026-12-24",
  "/team": "2026-12-24",
  "/team/aneeb": "2026-12-27",
  "/products": "2026-12-30",
  "/products/relay": "2026-12-30",
  "/products/kept": "2026-12-30",
  "/products/clipdesk": "2026-12-30",
  "/products/perkly": "2026-12-30",
};

/** A guide carries its own updated date; a legal document carries its version date. */
const guideUpdated = new Map(guides.map((g) => [`/guides/${g.slug}`, g.updated]));
const documentUpdated = new Map(
  publicDocuments.map((d) => [`/legal/${d.slug}`, d.updatedAt]),
);

/** Studies whose entry was rewritten; the rest use the site-wide content date. */
const projectUpdated: Record<string, string> = {
  "/work/relay": "2026-12-25",
  "/work/clipdesk": "2026-12-25",
  "/work/kept": "2026-12-30",
  "/work/perkly": "2026-12-30",
  "/work/breakthrough-pulse": "2026-12-25",
};

const dateFor = (path: string) =>
  pageUpdated[path] ??
  projectUpdated[path] ??
  guideUpdated.get(path) ??
  documentUpdated.get(path) ??
  CONTENT_UPDATED;

const abs = (path: string) => `${brand.url}${path === "/" ? "" : path}`;

/** Photographs, product screenshots and share images for Google Images. */
function imagesFor(path: string): string[] {
  const images = new Set<string>();
  const share = socialImagePath(path);
  if (share) images.add(abs(share));

  if (path.startsWith("/team/")) {
    const person = specialists.find((item) => `/team/${item.id}` === path);
    if (person?.photo) images.add(abs(person.photo));
  }

  if (path === "/products" || path.startsWith("/products/")) {
    const listed =
      path === "/products" ? products : products.filter((product) => `/products/${product.slug}` === path);
    for (const product of listed) {
      for (const view of product.views) images.add(abs(view.src));
      images.add(abs(product.mobile.src));
    }
  }

  if (path.startsWith("/work/")) {
    const project = projects.find((item) => `/work/${item.id}` === path);
    if (project?.image) images.add(abs(project.image));
    const product = products.find((item) => item.slug === project?.id);
    if (product) {
      for (const view of product.views) images.add(abs(view.src));
    }
  }

  return [...images];
}

type Entry = MetadataRoute.Sitemap[number];
type Frequency = NonNullable<Entry["changeFrequency"]>;

/** Pages a buyer acts on: the offer, the price and the way in. */
const commercial = new Set([
  "/vibe-code-cleanup",
  "/pricing",
  "/start",
  "/contact",
  "/missions",
  "/work",
  "/read",
  "/session",
  "/check",
  "/first-slice",
  "/second-chair",
  "/how-it-works",
]);

/** Reference pages that rarely change and are not why anyone searches. */
const reference = new Set([
  "/notices",
  "/security",
  "/careers",
  "/lab",
  "/demo",
  "/match",
  "/direct",
]);

function weight(path: string): { priority: number; changeFrequency: Frequency } {
  if (path === "/") return { priority: 1, changeFrequency: "weekly" };
  if (commercial.has(path)) return { priority: 0.9, changeFrequency: "weekly" };
  if (path.startsWith("/missions/"))
    return { priority: 0.8, changeFrequency: "monthly" };
  if (path.startsWith("/industries") || path.startsWith("/technologies"))
    return { priority: 0.7, changeFrequency: "monthly" };
  if (path === "/guides") return { priority: 0.8, changeFrequency: "monthly" };
  if (path.startsWith("/guides/"))
    return { priority: 0.8, changeFrequency: "monthly" };
  if (path.startsWith("/work/")) return { priority: 0.6, changeFrequency: "monthly" };
  if (path.startsWith("/team/")) return { priority: 0.5, changeFrequency: "monthly" };
  if (path.startsWith("/direct/")) return { priority: 0.3, changeFrequency: "yearly" };
  if (path.startsWith("/legal")) return { priority: 0.3, changeFrequency: "yearly" };
  if (reference.has(path)) return { priority: 0.4, changeFrequency: "monthly" };
  return { priority: 0.7, changeFrequency: "monthly" };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const roles = await listOpenings().catch(() => []);
  const jobs: MetadataRoute.Sitemap = roles.filter(r=>r.status==="open").map(r=>({
    url:canonicalUrl(rolePath(r)),changeFrequency:"daily",priority:0.8
  }));
  const indexedRoutes = [
    ...staticPublicRoutes,
    ...publishedIndustries.map((industry) => industry.href),
    ...publishedTechnologies.map((technology) => technology.href),
    ...guides.map((guide) => `/guides/${guide.slug}`),
    ...projects.map((p) => "/work/" + p.id),
    ...products.map((product) => `/products/${product.slug}`),
    ...capabilities.map((c) => c.href),
    ...missions.map((mission) => `/missions/${mission.slug}`),
    ...specialists.map((person) => `/team/${person.id}`),
    ...specialists.map((person) => `/direct/${person.id}`),
    ...publicDocuments.map((d) => "/legal/" + d.slug),
  ];

  // One entry per address, and nothing robots.txt blocks.
  const entries = [...new Set<string>(indexedRoutes)]
    .filter((path) => !isDisallowed(path))
    .map((path) => ({
      url: canonicalUrl(path),
      lastModified: dateFor(path),
      ...weight(path),
      images: imagesFor(path),
    }));
  return [...entries,...jobs];
}
