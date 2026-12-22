import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { edition } from "@/config/site";
import { lots } from "@/content/lots";
import { missions } from "@/content/missions";
import { specialists } from "@/content/specialists";
import { legalDocuments } from "@/content/documents";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = brand.url;

  const indexedRoutes = [
    "/",
    "/missions",
    "/check",
    "/read",
    "/pricing",
    "/session",
    "/first-slice",
    "/how-it-works",
    "/standard",
    "/second-chair",
    "/products",
    "/lab",
    "/demo",
    "/work",
    "/team",
    "/careers",
    "/about",
    "/notices",
    "/contact",
    "/security",
    "/match",
    "/direct",
    "/legal",
    "/legal/data",
    "/legal/terms",
    "/legal/privacy-policy",
    "/legal/cookie-policy",
    "/legal/accessibility",
    "/legal/complaints",
    "/legal/sub-processors",
    ...lots.map((lot) => `/work/${lot.slug}`),
    ...missions.map((mission) => `/missions/${mission.slug}`),
    ...specialists.map((person) => `/team/${person.id}`),
    ...specialists.map((person) => `/direct/${person.id}`),
    ...legalDocuments.flatMap((doc) => [
      `/legal/${doc.slug}`,
      ...(doc.aliases?.map((alias) => `/legal/${alias}`) ?? []),
    ]),
  ];

  return indexedRoutes.map((path) => ({
    url: `${base}${path}`,
    // The edition's publication date. `new Date()` here would claim every page
    // changed on every request.
    lastModified: new Date(edition.iso),
    changeFrequency: "weekly" as const,
    priority: path.startsWith("/legal")
      ? 0.5
      : path === "/"
        ? 1
        : path.startsWith("/work/") || path.startsWith("/team/")
          ? 0.6
          : 0.8,
  }));
}
