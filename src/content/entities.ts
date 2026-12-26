/**
 * Canonical entity registry.
 *
 * Every public person, product, service, project, guide and tool is listed
 * here with a stable `@id`. Structured data, the sitemap and the internal
 * record all read from this file so names, ownership and sameAs links cannot
 * drift apart.
 *
 * Facts come from the public content modules. A sameAs URL is included only
 * when it is already published on the person's record or has been fetched
 * and matched to that person. Nothing here invents employment, a photograph
 * or a professional profile.
 */
import { brand } from "@/config/brand";
import { affiliationOf } from "./specialists";
import { specialists } from "./specialists";
import { products } from "./products";
import { projects } from "./projects";
import { serviceLines } from "./services";
import { guides } from "./guides";
import type { Specialist } from "./types";

export const ORGANIZATION_ID = `${brand.url}/#organization`;
export const WEBSITE_ID = `${brand.url}/#website`;

export const personEntityId = (id: string) => `${brand.url}/team/${id}#person`;
export const profileEntityId = (id: string) => `${brand.url}/team/${id}#profile`;
export const productEntityId = (slug: string) => `${brand.url}/products#${slug}`;
export const projectEntityId = (id: string) => `${brand.url}/work/${id}#project`;
export const serviceEntityId = (id: string) => `${brand.url}/services#${id}`;
export const guideEntityId = (slug: string) => `${brand.url}/guides/${slug}#article`;
export const toolEntityId = (slug: string) => `${brand.url}/tools/${slug}#app`;

export type EntityKind =
  | "organization"
  | "website"
  | "person"
  | "product"
  | "service"
  | "project"
  | "guide"
  | "tool";

export type ProjectClass = "company-owned" | "engineering-study" | "client-work";

export type RegistryEntity = {
  id: string;
  kind: EntityKind;
  name: string;
  url: string;
  sameAs: string[];
};

/** Confirmed public profiles for a person. Empty strings stay unpublished. */
export function verifiedSameAs(person: Pick<Specialist, "linkedin" | "github" | "upwork">) {
  return [person.linkedin, person.github, person.upwork].filter(
    (url): url is string => Boolean(url?.startsWith("https://")),
  );
}

/**
 * Only the founder is published as working for the studio. Other directory
 * profiles carry an affiliation label (independent practice, past association,
 * proposed collaboration, studio network) that is not employment.
 */
export function worksForStudio(personId: string) {
  return personId === "aneeb";
}

export function projectClass(kind: "practice" | "studio" | "experience"): ProjectClass {
  if (kind === "studio") return "company-owned";
  if (kind === "experience") return "client-work";
  return "engineering-study";
}

export const tools = [
  {
    slug: "mvp-cost",
    name: "MVP cost calculator",
    path: "/tools/mvp-cost",
    description:
      "A calculator that estimates a first-release range from the published studio prices.",
  },
  {
    slug: "build-vs-buy",
    name: "Build vs buy",
    path: "/tools/build-vs-buy",
    description:
      "A written comparison of building a capability and buying an existing product.",
  },
] as const;

export function organizationEntity(): RegistryEntity {
  return {
    id: ORGANIZATION_ID,
    kind: "organization",
    name: brand.legalName,
    url: brand.url,
    sameAs: [...brand.profiles],
  };
}

export function personEntities(): RegistryEntity[] {
  return specialists.map((person) => ({
    id: personEntityId(person.id),
    kind: "person" as const,
    name: person.name,
    url: `${brand.url}/team/${person.id}`,
    sameAs: verifiedSameAs(person),
  }));
}

export function productEntities(): RegistryEntity[] {
  return products.map((product) => ({
    id: productEntityId(product.slug),
    kind: "product" as const,
    name: product.name,
    url: product.site.href,
    sameAs: [product.site.href],
  }));
}

export function serviceEntities(): RegistryEntity[] {
  return serviceLines.map((line) => ({
    id: serviceEntityId(line.id),
    kind: "service" as const,
    name: line.name,
    url: `${brand.url}/services#${line.id}`,
    sameAs: [],
  }));
}

export function projectEntities(): RegistryEntity[] {
  return projects.map((project) => ({
    id: projectEntityId(project.id),
    kind: "project" as const,
    name: project.name,
    url: `${brand.url}/work/${project.id}`,
    sameAs: project.urls.map((link) => link.href).filter((href) => href.startsWith("https://")),
  }));
}

export function guideEntities(): RegistryEntity[] {
  return guides.map((guide) => ({
    id: guideEntityId(guide.slug),
    kind: "guide" as const,
    name: guide.h1,
    url: `${brand.url}/guides/${guide.slug}`,
    sameAs: [],
  }));
}

export function toolEntities(): RegistryEntity[] {
  return tools.map((tool) => ({
    id: toolEntityId(tool.slug),
    kind: "tool" as const,
    name: tool.name,
    url: `${brand.url}${tool.path}`,
    sameAs: [],
  }));
}

export function entityRegistry(): RegistryEntity[] {
  return [
    organizationEntity(),
    {
      id: WEBSITE_ID,
      kind: "website",
      name: brand.legalName,
      url: brand.url,
      sameAs: [],
    },
    ...personEntities(),
    ...productEntities(),
    ...serviceEntities(),
    ...projectEntities(),
    ...guideEntities(),
    ...toolEntities(),
  ];
}

export function validateEntityRegistry(): string[] {
  const problems: string[] = [];
  const registry = entityRegistry();
  const ids = registry.map((entity) => entity.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) problems.push(`duplicate entity ids: ${dupes.join(", ")}`);

  for (const person of specialists) {
    if (!person.name.trim()) problems.push(`${person.id}: empty name`);
    if (!person.role.trim()) problems.push(`${person.id}: empty role`);
    if (!person.bio.trim()) problems.push(`${person.id}: empty biography`);
    if (person.photo && !person.photo.startsWith("/team/"))
      problems.push(`${person.id}: photograph is not a team asset`);
    if (person.photoStatus === "Photo" && !person.photo)
      problems.push(`${person.id}: photo status is Photo but no file is named`);
    if (person.photoStatus === "Photo pending" && person.photo)
      problems.push(`${person.id}: photo is published while status is pending`);
    for (const url of verifiedSameAs(person)) {
      if (!url.startsWith("https://")) problems.push(`${person.id}: sameAs is not https`);
    }
  }

  const founder = specialists.find((person) => person.id === "aneeb");
  if (!founder) problems.push("founder profile aneeb is missing");
  if (founder && affiliationOf(founder) !== "Studio founder")
    problems.push("founder affiliation is not Studio founder");

  for (const product of products) {
    if (!product.site.href.startsWith("https://"))
      problems.push(`${product.slug}: product site is not https`);
    const project = projects.find((entry) => entry.id === product.slug);
    if (!project) problems.push(`${product.slug}: no matching project record`);
    if (project && project.kind !== "studio")
      problems.push(`${product.slug}: product project is not studio-owned`);
  }

  for (const guide of guides) {
    if (!specialists.some((person) => person.id === guide.authorId))
      problems.push(`${guide.slug}: author ${guide.authorId} is not a public profile`);
  }

  const credited = new Set(projects.flatMap((project) => project.contributions.map((c) => c.personId)));
  for (const id of credited) {
    if (!specialists.some((person) => person.id === id))
      problems.push(`contribution names unknown person ${id}`);
  }

  return problems;
}
