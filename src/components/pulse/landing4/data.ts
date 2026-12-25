import { needs } from "@/content/capabilities";
import { ladder } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { closeStages } from "@/content/process";
import { getProject, projects, projectStatusLabel } from "@/content/projects";
import { getSpecialist, specialists } from "@/content/specialists";
import { plainRung } from "../landing3/copy";
import { resolve } from "../network";
import { projectArtwork } from "../projectArtwork";

/** The promise on the first screen, by the journey a link asks for. */
const headlines = {
  "new-product": {
    lines: ["Your idea,", "shipped"],
    sentence: "Senior engineers scope it, build it and hand it over, at a published fixed price.",
  },
  existing: {
    lines: ["Your stalled build,", "shipped"],
    sentence: "We read your code, find what is holding the release back and ship it with you.",
  },
  ai: {
    lines: ["Your AI feature,", "shipped"],
    sentence: "We build AI into the tools your team already uses and test it on real cases.",
  },
} as const;

type Goal = keyof typeof headlines;

/** `?goal=` and `?need=` keep working, silently: no switcher is shown. */
export function needFor(goal?: string, need?: string) {
  return (needs.find((n) => n.id === need) ?? needs.find((n) => n.id === goal) ?? needs[0]).id;
}
export function goalFor(goal?: string, need?: string): Goal {
  const id = needFor(goal, need);
  return id === "systems" || id === "run" ? "existing" : (id as Goal);
}
export function headlineFor(goal?: string, need?: string) {
  return headlines[goalFor(goal, need)];
}

/* ── Everything below is derived from the content files; nothing is typed by hand. ── */

export type Rung = {
  id: string;
  name: string;
  meter: string;
  price: string;
  /** The published price while a launch offer reduces it. */
  was: string | null;
  href: string;
};

export function rungFor(id: string, now: Date): Rung {
  const rung = ladder.find((item) => item.id === id) ?? ladder[0];
  const offer = offerPrice(rung.id, now);
  return {
    id: rung.id,
    name: plainRung[rung.id] ?? rung.name,
    meter: rung.meter,
    price: offer ? offer.offer : rung.price,
    was: offer ? offer.original : null,
    href: rung.href,
  };
}

/** The four ways in, cheapest first. The larger engagements live on /pricing. */
export const costOptions = (now: Date) => ["read", "session", "check", "slice"].map((id) => rungFor(id, now));

export function offerLine(now: Date) {
  const offer = activeOffer(now);
  return offer ? `${offer.headline} until ${offerEndLabel(offer)}.` : null;
}

/** The five needs in a few words each, for a choice that fits a thumb. */
const shortNeed: Record<string, string> = {
  "new-product": "Build a new product",
  ai: "Put AI into production",
  existing: "Finish what is stuck",
  systems: "Untangle a hard problem",
  run: "Keep it running",
};

export type GraphNode = { id: string; name: string; href: string };
export type GraphNeed = {
  id: string;
  label: string;
  people: GraphNode[];
  projects: GraphNode[];
  /** `need` or a person id, to a person or project id. */
  edges: { from: string; to: string }[];
  start: Rung;
};

/** The studio's own products are not shown as covers on this page. */
const ownProducts = new Set(["relay", "clipdesk", "breakthrough-pulse"]);
const bare = (ref: string) => ref.slice(ref.indexOf(":") + 1);

export function graphNeeds(now: Date): GraphNeed[] {
  return needs.map((need) => {
    const { edges } = resolve({ kind: "need", id: need.id });
    const people = need.people
      .map(getSpecialist)
      .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)))
      .slice(0, 4);
    const shown = new Set(people.map((person) => person.id));
    const links = (project: string) =>
      edges.filter((edge) => edge.to === "project:" + project && shown.has(bare(edge.from))).length;
    const work = need.examples
      .filter((id) => !ownProducts.has(id))
      .sort((a, b) => links(b) - links(a))
      .slice(0, 3);
    return {
      id: need.id,
      label: shortNeed[need.id] ?? need.need,
      people: people.map((person) => ({
        id: person.id,
        name: person.name.split(" ")[0],
        href: "/team/" + person.id,
      })),
      projects: work.map(getProject).map((project) => ({
        id: project.id,
        name: project.name,
        href: "/work/" + project.lotSlug,
      })),
      /* Few lines: the need to each person, then one line into each study. */
      edges: [
        ...people.map((person) => ({ from: "need", to: person.id })),
        ...work.flatMap((project) => {
          const edge = edges.find((item) => item.to === "project:" + project && shown.has(bare(item.from)));
          return edge ? [{ from: bare(edge.from), to: project }] : [];
        }),
      ],
      start: rungFor(need.ladderId, now),
    };
  });
}

/** Every person and project the graph can show, for the server to render once. */
export function graphCast(list: GraphNeed[]) {
  const unique = (nodes: GraphNode[]) => [...new Map(nodes.map((node) => [node.id, node])).values()];
  return {
    people: unique(list.flatMap((need) => need.people)),
    projects: unique(list.flatMap((need) => need.projects)),
  };
}

const firstSentence = (text: string) => {
  const end = text.indexOf(". ");
  return end < 0 ? text : text.slice(0, end + 1);
};

/** The three studies with commissioned artwork. */
export const proof = ["deepidv", "sully", "olx-mall"].map(getProject).map((project) => ({
  id: project.id,
  name: project.name,
  href: "/work/" + project.lotSlug,
  status: projectStatusLabel[project.status],
  art: projectArtwork(project).src,
  problem: firstSentence(project.challenge),
  stack: project.technologies.slice(0, 4),
}));
export const studyCount = projects.filter((project) => project.status === "study").length;

const stage = (id: string) => closeStages.find((item) => item.id === id) ?? closeStages[0];
/** Four steps, in the studio's own published words. */
export const steps = (
  [
    ["Brief", "read"],
    ["Written scope", "scope"],
    ["Build", "build"],
    ["Handover", "handover"],
  ] as const
).map(([title, id]) => ({
  title,
  line: firstSentence(stage(id).happens),
  receive: stage(id).receive,
}));

/** People with a published photograph, as on their public record. */
export const faces = specialists.filter((person) => person.photo);
