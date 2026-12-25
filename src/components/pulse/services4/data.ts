import { capabilities, needs } from "@/content/capabilities";
import { publishedIndustries, publishedTechnologies, stats } from "@/content/knowledge";
import { ladder, ladderPrices, money } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice, offerText } from "@/content/launch-offer";
import { projectStatusLabel, projectsForCapability } from "@/content/projects";
import { serviceLines, serviceProject, serviceStart } from "@/content/services";
import { getSpecialist } from "@/content/specialists";
import { bookingUrl } from "@/content/booking";
import { plainRung } from "../landing3/copy";

/**
 * Everything the services preview shows, derived from the content modules.
 * The only words typed here are the short tile labels, the tone of each
 * service line and which lines answer which buyer need.
 */

export type Tone = "blue" | "mist" | "mint" | "coral" | "peach" | "paper" | "ink";

/** Presentation only: a short label and a brand tone for each service line. */
const look: Record<string, { short: string; tone: Tone }> = {
  "ai-applications": { short: "AI apps", tone: "blue" },
  "ai-automation": { short: "AI automation", tone: "mist" },
  "web-applications": { short: "Web apps", tone: "mint" },
  "mobile-applications": { short: "Mobile apps", tone: "coral" },
  "saas-platforms": { short: "SaaS platforms", tone: "peach" },
  "mvp-first-release": { short: "MVP, first release", tone: "paper" },
  "rescue-audit": { short: "Rescue and audit", tone: "ink" },
};

/** Which service lines answer each buyer need, most direct first. */
const answers: Record<string, string[]> = {
  "new-product": ["mvp-first-release", "web-applications", "mobile-applications", "saas-platforms"],
  ai: ["ai-applications", "ai-automation"],
  existing: ["rescue-audit", "web-applications"],
  systems: ["saas-platforms", "rescue-audit", "ai-automation"],
  run: ["saas-platforms", "rescue-audit"],
};

export type Price = { now: string; was: string | null };
export type RungView = {
  id: string;
  name: string;
  plain: string;
  meter: string;
  body: string;
  credit: string;
  href: string;
  price: Price;
};

export type TechView = {
  id: string;
  name: string;
  group: string;
  href: string;
  projects: number;
  people: number;
};

export type LineView = {
  id: string;
  name: string;
  short: string;
  tone: Tone;
  summary: string;
  includes: string[];
  notIncluded: string;
  typical: string;
  covers: { id: string; name: string; href: string }[];
  stack: TechView[];
  proof: { id: string; name: string; label: string; href: string; study: boolean }[];
  people: { id: string; name: string; role: string; href: string }[];
  start: RungView;
  book: string;
};

const capabilityById = new Map(capabilities.map((item) => [item.id, item]));

/** Booking opens the owner's scheduling link when one is set, the intake otherwise. */
export const bookHref = (capabilityId?: string) =>
  bookingUrl ?? (capabilityId ? `/start?capability=${capabilityId}` : "/start");
export const bookIsExternal = Boolean(bookingUrl);

function rungView(id: string, now: Date): RungView {
  const rung = ladder.find((item) => item.id === id) ?? ladder[0];
  const offer = offerPrice(rung.id, now);
  return {
    id: rung.id,
    name: rung.name,
    plain: plainRung[rung.id] ?? rung.name,
    meter: rung.meter,
    body: rung.body,
    credit: rung.credit,
    href: rung.href,
    price: offer ? { now: offer.offer, was: offer.original } : { now: rung.price, was: null },
  };
}

/**
 * The published technologies behind a line. Ranked by how often this line's
 * own studies and specialists use each one; the figures shown are the public
 * totals from the knowledge model, the same ones the technology page shows.
 */
function stackFor(capabilityIds: string[]): TechView[] {
  const lineProjects = new Map(
    capabilityIds.flatMap((id) => projectsForCapability(id)).map((project) => [project.id, project]),
  );
  const linePeople = new Set(capabilityIds.flatMap((id) => capabilityById.get(id)?.people ?? []));
  const ranked = publishedTechnologies
    .map((tech) => {
      const inProjects = tech.projects.filter((project) => lineProjects.has(project.id)).length;
      const inPeople = tech.people.filter((id) => linePeople.has(id)).length;
      return { tech, score: inProjects * 2 + inPeople, used: inProjects + inPeople > 0 };
    })
    .filter((item) => item.used)
    .sort((a, b) => b.score - a.score);
  /* One per group first, so the four on show span the stack. */
  const seen = new Set<string>();
  const lead = ranked.filter((item) => !seen.has(item.tech.group) && seen.add(item.tech.group));
  const ordered = [...lead.slice(0, 4), ...ranked.filter((item) => !lead.slice(0, 4).includes(item))];
  return ordered.map(({ tech }) => ({
    id: tech.id,
    name: tech.name,
    group: tech.group,
    href: tech.href,
    projects: tech.projects.length,
    people: tech.people.length,
  }));
}

export function buildLines(now: Date): LineView[] {
  return serviceLines.map((line) => {
    const people = [...new Set(line.capabilityIds.flatMap((id) => capabilityById.get(id)?.people ?? []))]
      .map((id) => getSpecialist(id))
      /* Published photographs first; the order within each group is the content's. */
      .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
    return {
      id: line.id,
      name: line.name,
      short: look[line.id]?.short ?? line.name,
      tone: look[line.id]?.tone ?? "mist",
      summary: line.summary,
      includes: line.includes,
      notIncluded: line.notIncluded,
      typical: line.typical,
      covers: line.capabilityIds.map((id) => {
        const capability = capabilityById.get(id)!;
        return { id, name: capability.need, href: capability.href };
      }),
      stack: stackFor(line.capabilityIds),
      proof: line.evidence.map((id) => {
        const project = serviceProject(id);
        return {
          id,
          name: project.name,
          label: projectStatusLabel[project.status],
          href: `/work/${id}`,
          study: project.kind === "practice",
        };
      }),
      people: people.map((person) => ({
        id: person.id,
        name: person.name,
        role: person.role,
        href: `/team/${person.id}`,
      })),
      start: rungView(serviceStart(line.startsAt).id, now),
      book: bookHref(line.capabilityIds[0]),
    };
  });
}

export type NeedView = {
  id: string;
  need: string;
  involves: string;
  lines: string[];
  start: RungView;
  book: string;
};

export function buildNeeds(now: Date): NeedView[] {
  const known = new Set(serviceLines.map((line) => line.id));
  return needs.map((need) => ({
    id: need.id,
    need: need.need,
    involves: need.involves,
    lines: (answers[need.id] ?? []).filter((id) => known.has(id)),
    start: rungView(need.ladderId, now),
    book: bookHref(need.capability),
  }));
}

export function buildPath(now: Date): RungView[] {
  return ["read", "session", "check", "slice"].map((id) => rungView(id, now));
}

export function buildStrips() {
  const industries = [...publishedIndustries]
    .sort((a, b) => b.projects.length - a.projects.length)
    .map((item) => ({ id: item.id, name: item.short, href: item.href, count: item.projects.length }));
  const technologies = publishedTechnologies.map((tech) => ({
    id: tech.id,
    name: tech.name,
    group: tech.group as string,
    href: tech.href,
    projects: tech.projects.length,
    people: tech.people.length,
  }));
  return {
    industries,
    technologies,
    maxIndustry: Math.max(...industries.map((item) => item.count), 1),
    maxProjects: Math.max(...technologies.map((item) => item.projects), 1),
    maxPeople: Math.max(...technologies.map((item) => item.people), 1),
  };
}

export function buildFacts(now: Date) {
  const offer = activeOffer(now);
  const full = `${money(ladderPrices.closeMin)} to ${money(ladderPrices.closeMax)}`;
  return {
    stats,
    offer: offer ? { percent: offer.percent, ends: offerEndLabel(offer) } : null,
    fullProject: { now: offerText(full, now) ?? full, was: offerText(full, now) ? full : null } as Price,
  };
}

export type Strips = ReturnType<typeof buildStrips>;
export type Facts = ReturnType<typeof buildFacts>;
