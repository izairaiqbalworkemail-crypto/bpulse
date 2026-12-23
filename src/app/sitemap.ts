import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { projects } from "@/content/projects";
import { capabilities } from "@/content/capabilities";
import { missions } from "@/content/missions";
import { specialists } from "@/content/specialists";
import { publicDocuments } from "@/content/documents";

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
    "/start",
    ...projects.map((p) => "/work/" + p.id),
    ...capabilities.map((c) => c.href),
    ...missions.map((mission) => `/missions/${mission.slug}`),
    ...specialists.map((person) => `/team/${person.id}`),
    ...specialists.map((person) => `/direct/${person.id}`),
    ...publicDocuments.map((d) => "/legal/" + d.slug),
  ];

  return indexedRoutes.map((path) => ({
    url: `${base}${path}`,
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
