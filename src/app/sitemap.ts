import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { capabilities } from "@/content/capabilities";
import { missions } from "@/content/missions";
import { specialists } from "@/content/specialists";
import { publicDocuments } from "@/content/documents";
import { publishedIndustries, publishedTechnologies } from "@/content/knowledge";
import { guides } from "@/content/guides";
import {
  CONTENT_UPDATED,
  canonicalUrl,
  isDisallowed,
  staticPublicRoutes,
} from "@/lib/seo";

type Entry = MetadataRoute.Sitemap[number];
type Frequency = NonNullable<Entry["changeFrequency"]>;

/** Pages a buyer acts on: the offer, the price and the way in. */
const commercial = new Set([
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

export default function sitemap(): MetadataRoute.Sitemap {
  const indexedRoutes = [
    ...staticPublicRoutes,
    ...publishedIndustries.map((industry) => industry.href),
    ...publishedTechnologies.map((technology) => technology.href),
    ...guides.map((guide) => `/guides/${guide.slug}`),
    ...projects.map((p) => "/work/" + p.id),
    ...capabilities.map((c) => c.href),
    ...missions.map((mission) => `/missions/${mission.slug}`),
    ...specialists.map((person) => `/team/${person.id}`),
    ...specialists.map((person) => `/direct/${person.id}`),
    ...publicDocuments.map((d) => "/legal/" + d.slug),
  ];

  // One entry per address, and nothing robots.txt blocks.
  return [...new Set<string>(indexedRoutes)]
    .filter((path) => !isDisallowed(path))
    .map((path) => ({
      url: canonicalUrl(path),
      lastModified: CONTENT_UPDATED,
      ...weight(path),
    }));
}
