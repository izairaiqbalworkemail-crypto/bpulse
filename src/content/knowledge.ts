/**
 * The canonical public knowledge model.
 *
 * Projects → People → Capabilities → Industries → Technologies, derived from
 * the public content files only. Nothing here reads the internal register
 * (`master.ts`), so every record in this file is safe for pages, search,
 * metadata and the sitemap.
 *
 * Three kinds of relationship are kept apart on purpose:
 *  - `credits`: an explicit contribution written on the project entry.
 *  - `relevant`: people whose discipline matches the work. Not a credit.
 *  - `related`: projects that share an industry, capability or technology.
 *
 * Counts on any page must come from `stats` or from the arrays below, never
 * from a literal.
 */
import { capabilities, type Capability } from "./capabilities";
import { cleanupToolNames } from "./cleanup-tools";
import { guides } from "./guides";
import { productPath, products } from "./products";
import { projects, type ProjectEntry } from "./projects";
import { specialists } from "./specialists";

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A page needs this many published projects behind it to exist. */
export const EVIDENCE_THRESHOLD = 3;

/**
 * Whether the /industries and /technologies pages exist in this build.
 * Navigation, the footer and search only point at them when this is true.
 */
export const DISCOVERY_PAGES_LIVE = true;

/* ── Industries ─────────────────────────────────────────────────────────── */

type IndustryDef = { id: string; name: string; short: string; raw: string[] };

/** Raw `project.industry` values folded into the industries we can evidence. */
const industryDefs: IndustryDef[] = [
  { id: "fintech", name: "Fintech and lending", short: "Fintech", raw: ["Fintech"] },
  { id: "healthcare", name: "Healthcare", short: "Healthcare", raw: ["Healthcare"] },
  {
    id: "commerce",
    name: "Commerce and marketplaces",
    short: "Commerce",
    raw: ["Commerce", "Marketplace", "Automotive", "Logistics"],
  },
  {
    id: "compliance",
    name: "Identity and compliance",
    short: "Compliance",
    raw: ["Compliance", "Safety"],
  },
  {
    id: "publishing",
    name: "Publishing and content",
    short: "Publishing",
    raw: ["Publishing", "Education"],
  },
  {
    id: "software",
    name: "Software and infrastructure",
    short: "Software",
    raw: ["Software", "Infrastructure", "Operations", "Mapping", "Recruitment"],
  },
];

export type Industry = {
  id: string;
  name: string;
  short: string;
  href: string;
  projects: ProjectEntry[];
  capabilities: Capability[];
  technologies: string[];
  /** Specialist ids whose discipline matches this work. Not project credits. */
  relevantPeople: string[];
  /** False when the evidence is too thin for a page of its own. */
  published: boolean;
};

const lower = (value: string) => value.toLowerCase();

const byCount = <T>(items: T[]) => {
  const count = new Map<T, number>();
  for (const item of items) count.set(item, (count.get(item) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([item]) => item);
};

const capabilityById = new Map(capabilities.map((c) => [c.id, c]));
const specialistIds = new Set(specialists.map((p) => p.id));

function relevantPeopleFor(items: ProjectEntry[], limit = 4) {
  const caps = byCount(items.flatMap((p) => p.capabilities));
  const people = byCount(
    caps.flatMap((id) => capabilityById.get(id)?.people ?? [])
  );
  return people.filter((id) => specialistIds.has(id)).slice(0, limit);
}

export const industries: Industry[] = industryDefs.map((def) => {
  const items = projects.filter((p) => def.raw.includes(p.industry));
  return {
    id: def.id,
    name: def.name,
    short: def.short,
    href: `/industries/${def.id}`,
    projects: items,
    capabilities: byCount(items.flatMap((p) => p.capabilities))
      .map((id) => capabilityById.get(id))
      .filter((c): c is Capability => Boolean(c)),
    technologies: byCount(items.flatMap((p) => p.technologies)),
    relevantPeople: relevantPeopleFor(items),
    published: items.length >= EVIDENCE_THRESHOLD,
  };
});

export const publishedIndustries = industries.filter((i) => i.published);
export const findIndustry = (id: string) =>
  publishedIndustries.find((i) => i.id === id);
export const industryForProject = (project: Pick<ProjectEntry, "industry">) =>
  industries.find((i) =>
    industryDefs.find((d) => d.id === i.id)!.raw.includes(project.industry)
  );

/* ── Technologies ───────────────────────────────────────────────────────── */

/** Tags that describe a pattern, not a technology someone would search for. */
const notATechnology = new Set([
  "REST",
  "CDN",
  "JWT",
  "AI workflows",
  "Technical SEO",
  "Mobile APIs",
  "Device sensors",
  "Pedestrian dead reckoning",
  "Object storage",
  "Row-level security",
  "JSON-LD",
  "OWASP",
  "System Design",
  "SEO",
  "GEO",
  "ASO",
  "AEO",
]);

export type TechnologyGroup =
  | "Frontend"
  | "Backend"
  | "Mobile"
  | "Data"
  | "AI"
  | "Cloud"
  | "DevOps"
  | "Other";

const technologyGroups: Record<string, TechnologyGroup> = {
  React: "Frontend",
  "Next.js": "Frontend",
  Vite: "Frontend",
  Svelte: "Frontend",
  Astro: "Frontend",
  "Tailwind CSS": "Frontend",
  "shadcn/ui": "Frontend",
  "Framer Motion": "Frontend",
  TanStack: "Frontend",
  TypeScript: "Frontend",
  "Node.js": "Backend",
  NestJS: "Backend",
  "Ruby on Rails": "Backend",
  Python: "Backend",
  Flask: "Backend",
  GraphQL: "Backend",
  "React Native": "Mobile",
  Expo: "Mobile",
  NativeBase: "Mobile",
  RevenueCat: "Mobile",
  PostgreSQL: "Data",
  MySQL: "Data",
  MongoDB: "Data",
  Mongoose: "Data",
  Firestore: "Data",
  Supabase: "Data",
  Neon: "Data",
  Drizzle: "Data",
  Meilisearch: "Data",
  Sanity: "Data",
  LangChain: "AI",
  Langflow: "AI",
  Replicate: "AI",
  "fal.ai": "AI",
  "OpenAI Vision": "AI",
  AWS: "Cloud",
  "AWS Lambda": "Cloud",
  Vercel: "Cloud",
  Railway: "Cloud",
  Firebase: "Cloud",
  "Firebase Auth": "Cloud",
  "S3 API": "Cloud",
  Gunicorn: "Cloud",
  Cloudflare: "Cloud",
  FastAPI: "Backend",
  ".NET": "Backend",
  Stripe: "Backend",
  Redis: "Data",
  LLMs: "AI",
  RAG: "AI",
  Evals: "AI",
  TensorFlow: "AI",
  Docker: "DevOps",
  Kubernetes: "DevOps",
  Terraform: "DevOps",
  "CI/CD": "DevOps",
  Prometheus: "DevOps",
  Grafana: "DevOps",
  "Google Analytics": "Other",
  "Google Search Console": "Other",
  "Google Tag Manager": "Other",
};

/**
 * A technology earns a page on project evidence, or when at least two
 * specialists list it in their own stack, or when one of each exists.
 */
const technologyPublished = (projectCount: number, peopleCount: number) =>
  projectCount >= EVIDENCE_THRESHOLD ||
  peopleCount >= 2 ||
  (projectCount >= 1 && peopleCount >= 1);

export type Technology = {
  id: string;
  name: string;
  group: TechnologyGroup;
  href: string;
  projects: ProjectEntry[];
  capabilities: Capability[];
  /** Other technologies used alongside this one, most frequent first. */
  usedWith: string[];
  /** Specialist ids who list this technology in their own stack. */
  people: string[];
  published: boolean;
};

/**
 * Every technology named on a project record or in a specialist's own stack.
 * Project spelling wins when the two differ only by case.
 */
const technologyNames = (() => {
  const names = new Map<string, string>();
  for (const name of [
    ...byCount(projects.flatMap((p) => p.technologies)),
    ...byCount(specialists.flatMap((p) => p.stack)),
  ])
    if (!names.has(lower(name))) names.set(lower(name), name);
  return [...names.values()];
})();

export const technologies: Technology[] = technologyNames
  .filter((name) => !notATechnology.has(name))
  .map((name) => {
    const items = projects.filter((p) => p.technologies.includes(name));
    const people = specialists
      .filter((person) => person.stack.some((s) => lower(s) === lower(name)))
      .map((person) => person.id);
    return {
      id: slugify(name),
      name,
      group: technologyGroups[name] ?? "Other",
      href: `/technologies/${slugify(name)}`,
      projects: items,
      capabilities: byCount(items.flatMap((p) => p.capabilities))
        .map((id) => capabilityById.get(id))
        .filter((c): c is Capability => Boolean(c)),
      usedWith: byCount(
        items.flatMap((p) => p.technologies).filter((t) => t !== name)
      ).filter((t) => !notATechnology.has(t)),
      people,
      published: technologyPublished(items.length, people.length),
    };
  })
  .sort(
    (a, b) =>
      b.projects.length + b.people.length - (a.projects.length + a.people.length)
  );

export const publishedTechnologies = technologies.filter((t) => t.published);
export const findTechnology = (id: string) =>
  publishedTechnologies.find((t) => t.id === id);
/** The technology page for a tag, when one exists. */
export const technologyHref = (name: string) =>
  publishedTechnologies.find((t) => t.name === name)?.href;

/* ── People ─────────────────────────────────────────────────────────────── */

/** Projects a person is explicitly credited on, with the written line. */
export const creditsFor = (personId: string) =>
  projects.flatMap((project) =>
    project.contributions
      .filter((c) => c.personId === personId)
      .map((c) => ({ project, line: c.line }))
  );

/* ── Derived figures ────────────────────────────────────────────────────── */

export const stats = {
  projects: projects.length,
  studies: projects.filter((p) => p.kind === "practice").length,
  studioProjects: projects.filter((p) => p.kind === "studio").length,
  people: specialists.length,
  capabilities: capabilities.length,
  industries: publishedIndustries.length,
  technologies: publishedTechnologies.length,
} as const;

/* ── Search ─────────────────────────────────────────────────────────────── */

export type SearchKind =
  | "project"
  | "person"
  | "capability"
  | "industry"
  | "technology"
  | "page";

export type SearchEntry = {
  kind: SearchKind;
  id: string;
  title: string;
  /** One line shown under the title. */
  sub: string;
  href: string;
  /** Lower-cased text matched in addition to the title. */
  keywords: string;
};

const pages: [title: string, sub: string, href: string, keywords: string][] = [
  ["Vibe Code Cleanup", "Review and repair an AI-built app", "/vibe-code-cleanup", cleanupToolNames.join(" ").toLowerCase() + " rescue audit prototype production AI-generated code removal refactoring cleanup lab"],
  ["Start a project", "Tell us what you are building", "/start", "brief enquiry quote hire"],
  ["Pricing", "Published prices for every engagement", "/pricing", "cost rates price"],
  ["How it works", "What happens after you write to us", "/how-it-works", "process steps delivery"],
  ["The standard", "How quality is kept", "/standard", "engineering standard quality"],
  ["Products", "Relay, Kept, Clipdesk and Perkly", "/products", "relay kept clipdesk perkly"],
  ["About", "Who owns and runs the studio", "/about", "company studio lahore"],
  ["Contact", "Write to the studio directly", "/contact", "email phone"],
  ["Careers", "Work with us", "/careers", "jobs hiring"],
  ["Security", "How we handle your code and data", "/security", "privacy data"],
  [
    "MVP cost calculator",
    "Estimate a first release from the published prices",
    "/tools/mvp-cost",
    "mvp cost calculator estimate budget price",
  ],
  ["Guides", "Engineering notes on shipping software", "/guides", "guides articles notes"],
];

export function buildSearchIndex(): SearchEntry[] {
  const join = (...parts: (string | string[] | undefined)[]) =>
    parts.flat().filter(Boolean).join(" ").toLowerCase();
  const entries: SearchEntry[] = [
    ...projects.map((p) => ({
      kind: "project" as const,
      id: p.id,
      title: p.name,
      sub: p.scope,
      href: `/work/${p.id}`,
      keywords: join(p.industry, p.technologies, p.platforms, p.capabilities),
    })),
    ...specialists.map((p) => ({
      kind: "person" as const,
      id: p.id,
      title: p.name,
      sub: p.role,
      href: `/team/${p.id}`,
      keywords: join(p.stack, p.focus, p.domains),
    })),
    ...capabilities.map((c) => ({
      kind: "capability" as const,
      id: c.id,
      title: c.need,
      sub: c.involves,
      href: c.href,
      keywords: join(c.practice, c.technologies),
    })),
    ...publishedIndustries.map((i) => ({
      kind: "industry" as const,
      id: i.id,
      title: i.name,
      sub: `${i.projects.length} projects`,
      href: i.href,
      keywords: join(i.short, i.technologies.slice(0, 8)),
    })),
    ...publishedTechnologies.map((t) => ({
      kind: "technology" as const,
      id: t.id,
      title: t.name,
      sub: [
        t.group,
        t.projects.length ? `${t.projects.length} projects` : "",
        t.people.length ? `${t.people.length} specialists` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      href: t.href,
      keywords: join(t.group, t.usedWith.slice(0, 6)),
    })),
    ...products.map((product) => ({
      kind: "page" as const,
      id: productPath(product.slug),
      title: product.name,
      sub: product.availability,
      href: productPath(product.slug),
      keywords: `${product.slug} ${product.category} ${product.audience}`.toLowerCase(),
    })),
    ...pages.map(([title, sub, href, keywords]) => ({
      kind: "page" as const,
      id: href,
      title,
      sub,
      href,
      keywords,
    })),
    ...guides.map((guide) => ({
      kind: "page" as const,
      id: `/guides/${guide.slug}`,
      title: guide.title,
      sub: guide.description,
      href: `/guides/${guide.slug}`,
      keywords: `guide ${guide.h1} ${guide.related.label}`.toLowerCase(),
    })),
  ];
  return DISCOVERY_PAGES_LIVE
    ? entries
    : entries.filter((e) => e.kind !== "industry" && e.kind !== "technology");
}

/** Rank entries for a query. Title matches beat keyword matches. */
export function search(index: SearchEntry[], query: string, limit = 12) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return index
    .map((entry) => {
      const title = entry.title.toLowerCase();
      const body = `${entry.sub.toLowerCase()} ${entry.keywords}`;
      let score = 0;
      for (const term of terms) {
        if (title.startsWith(term)) score += 6;
        else if (title.includes(term)) score += 4;
        else if (body.includes(term)) score += 1;
        else return { entry, score: 0 };
      }
      return { entry, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.entry);
}

/* ── Validation ─────────────────────────────────────────────────────────── */

/** Every broken relationship in the public model. An empty list is the goal. */
export function validateKnowledge(): string[] {
  const issues: string[] = [];
  const dupes = (label: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) issues.push(`Duplicate ${label} id: ${id}`);
      seen.add(id);
    }
  };
  dupes("project", projects.map((p) => p.id));
  dupes("person", specialists.map((p) => p.id));
  dupes("capability", capabilities.map((c) => c.id));
  dupes("technology", technologies.map((t) => t.id));

  const known = new Set(industryDefs.flatMap((d) => d.raw));
  for (const p of projects) {
    if (!known.has(p.industry))
      issues.push(`Project ${p.id} has an unmapped industry: ${p.industry}`);
    for (const id of p.capabilities)
      if (!capabilityById.has(id))
        issues.push(`Project ${p.id} names an unknown capability: ${id}`);
    for (const c of p.contributions)
      if (!specialistIds.has(c.personId))
        issues.push(`Project ${p.id} credits an unknown person: ${c.personId}`);
    for (const id of p.people)
      if (!p.contributions.some((c) => c.personId === id))
        issues.push(`Project ${p.id} lists ${id} without a written contribution`);
  }
  for (const c of capabilities)
    for (const id of c.people)
      if (!specialistIds.has(id))
        issues.push(`Capability ${c.id} names an unknown person: ${id}`);
  return issues;
}
