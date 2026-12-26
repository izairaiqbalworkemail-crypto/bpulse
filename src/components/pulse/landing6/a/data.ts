import { needs } from "@/content/capabilities";
import { stats } from "@/content/knowledge";
import { ladder, ladderPrices, money } from "@/content/ladder";
import { activeOffer, offerPrice, offerText } from "@/content/launch-offer";
import { pricingIncluded } from "@/content/pricing";
import { closeStages } from "@/content/process";
import { projects, projectStatusLabel, type ProjectEntry } from "@/content/projects";

/*
  Episodes 2 to 5. Every price, duration, count, destination and project line
  is derived here from the content modules. Hand-written lines are the page's
  own copy; each restates a sentence in process.ts, pricing.ts, ladder.ts,
  missions.ts or capabilities.ts and adds no fact of its own.
*/

const step = (id: string) => ladder.find((item) => item.id === id) ?? ladder[0];
const stage = (id: string) => closeStages.find((item) => item.id === id);
const need = (id: string) => needs.find((item) => item.id === id) ?? needs[0];
const sentences = (text: string) => text.match(/[^.?!]+[.?!]/g)?.map((part) => part.trim()) ?? [text];
const included = (start: string) => pricingIncluded.items.find((item) => item.startsWith(start)) ?? "";

export type Priced = { name: string; meter: string; price: string; was: string | null; href: string };

function priced(id: string, now: Date): Priced {
  const item = step(id);
  const offer = offerPrice(id, now);
  return { name: item.name, meter: item.meter, price: offer ? offer.offer : item.price, was: offer ? offer.original : null, href: item.href };
}

/* ── 02 The situation ──────────────────────────────────────────────────── */

export type SituationId = "idea" | "stalled" | "ai";
export type Situation = {
  id: SituationId;
  tag: string;
  short: string;
  say: string;
  wrong: string;
  instead: string;
  link: { label: string; href: string };
  meter: string;
};

export function situations(): Situation[] {
  return [
    {
      id: "idea",
      tag: "New product",
      short: "Idea",
      say: "I have an idea. Nothing has shipped.",
      wrong: "Every new request bends the plan. No version is written down.",
      instead: "Scope is written and priced first. New ideas go into the next version.",
      link: { label: "See the First Slice: one working thing in production", href: need("new-product").href },
      meter: step("slice").meter,
    },
    {
      id: "stalled",
      tag: "Existing build",
      short: "Stalled build",
      say: "The build stalled near the finish.",
      wrong: "Staging works. The release depends on a checklist in one person’s head.",
      instead: "We read the repository, report in writing, then build a release path with a rollback.",
      link: { label: "See how we ship the last twenty percent", href: need("existing").href },
      meter: step("check").meter,
    },
    {
      id: "ai",
      tag: "AI",
      short: "AI",
      say: "Our AI works in the demo, not on real data.",
      wrong: "On real data, nothing checks the answers and nothing catches a wrong one.",
      instead: "The model gets a contract, an evaluation step and a fallback for when it is slow or wrong.",
      link: { label: "See how a model goes into the product", href: need("ai").href },
      meter: step("slice").meter,
    },
  ];
}

/* ── 03 What you get ───────────────────────────────────────────────────── */

export function deliverables(now: Date) {
  const read = step("read");
  const slice = priced("slice", now);
  const build = stage("build");
  const handover = stage("handover");
  return {
    reply: {
      when: `Within ${read.meter.toLowerCase()}`,
      title: "Written reply",
      /* "what we think is happening, what we would look at, and what we could not tell" */
      parts: ["What we think is happening", "What we would look at", "What we could not tell"],
      foot: read.name,
      price: read.price,
    },
    scope: {
      when: "Before any code",
      title: "Written scope",
      versions: ["v1", "v2", "v3"],
      rows: ["In scope", "Not in scope", "Diff from the last version"],
      change: "Change order, priced and re-signed",
      /* "Fixed scope in writing before any code" */
      foot: slice.name,
      fixed: "Fixed price",
      price: slice.price,
      was: slice.was,
    },
    people: {
      when: "With the scope",
      title: "Named engineers",
      /* "A named engineer, with a published credential" */
      credential: "Published credential",
      profile: "Public profile",
      line: build ? sentences(build.happens)[0] : "",
      count: stats.people,
      href: "/team",
    },
    updates: {
      when: "Every week of the build",
      title: "Written update",
      /* "Findings stay open, closed, or deferred with an owner and a date." */
      findings: [
        { state: "Closed", tone: "mint" },
        { state: "Open", tone: "blue" },
        { state: "Deferred", tone: "mute", note: "owner and date" },
      ],
      line: "Commits and environment status when connected",
    },
    handover: {
      when: "At the end",
      title: "Handover",
      /* "The runbook, the transfer log, the access revocation log, and the training." */
      rows: [
        { item: "Runbook", state: "Delivered" },
        { item: "Credentials", state: "Transferred" },
        { item: "Training", state: "Included" },
        { item: "Our access", state: "Revoked, dated log" },
      ],
      ip: included("IP assigned"),
      line: handover ? sentences(handover.happens)[2] : "",
    },
    link: { label: "See the scope a client receives", href: "/demo/scope" },
  };
}
export type Deliverables = ReturnType<typeof deliverables>;

/* ── 04 How it works ───────────────────────────────────────────────────── */

export type FlowStep = {
  id: "brief" | "scope" | "build" | "handover";
  name: string;
  short: string;
  we: string;
  you: string;
  takes: string;
  engagement: Priced | null;
  note: string;
};

export function flow(now: Date): FlowStep[] {
  const read = priced("read", now);
  const session = priced("session", now);
  const slice = priced("slice", now);
  const close = priced("close", now);
  const offer = activeOffer(now);
  const scope = stage("scope");
  const build = stage("build");
  const handover = stage("handover");
  const fromMonthly = money(ladderPrices.standingMin);
  const after = offerText(fromMonthly, now) ?? fromMonthly;
  return [
    {
      id: "brief",
      name: "Brief",
      short: "Brief",
      we: "A senior engineer writes back: what we think is happening, what we would look at and what we could not tell.",
      you: "Describe what is stuck. No repository, spec or budget needed.",
      takes: read.meter,
      engagement: read,
      note: "Nothing on it asks for a meeting.",
    },
    {
      id: "scope",
      name: "Written scope",
      short: "Scope",
      we: scope ? sentences(scope.happens)[0] : "",
      you: "Sign the locked scope. Any later change is priced and re-signed.",
      takes: `${session.meter} with a senior engineer`,
      engagement: session,
      note: step("session").credit,
    },
    {
      id: "build",
      name: "Build",
      short: "Build",
      we: `${build ? sentences(build.happens)[0] : ""} You get weekly written updates.`,
      you: "Read the updates. Nothing new to sign unless a change order lands.",
      takes: `${slice.meter} for the first slice`,
      engagement: slice,
      note: `Full project: ${close.name}, ${close.price}${offer ? ` with the launch offer` : ""}.`,
    },
    {
      id: "handover",
      name: "Handover",
      short: "Handover",
      we: handover ? sentences(handover.happens).slice(0, 2).join(" ") : "",
      you: "Accept the handover. You can run it without us.",
      takes: "",
      engagement: null,
      note: `Optional support after launch, from ${after} a month.`,
    },
  ];
}

export const flowLink = { label: "Read the whole process, step by step", href: "/how-it-works" };
export const flowIncluded = included("Handover training");
export const AUTO_MS = 7000;

/* ── 05 Selected work ──────────────────────────────────────────────────── */

/* Six featured studies chosen for range: six industries; web, mobile, AI and integration work. */
const PICKS = ["deepidv", "myusta", "olx-mall", "dubizzle-motors", "sully", "wearmeout"];

export type WorkCard = {
  id: string;
  name: string;
  href: string;
  problem: string;
  approach: string;
  industry: string;
  status: string;
  chips: string[];
  needs: string[];
  project: ProjectEntry;
};

export function selectedWork() {
  const picked = PICKS.map((id) => projects.find((project) => project.id === id)).filter(
    (project): project is ProjectEntry => Boolean(project && project.featured),
  );
  const cards: WorkCard[] = picked.map((project) => ({
    id: project.id,
    name: project.name,
    href: `/work/${project.id}`,
    problem: sentences(project.challenge)[0],
    approach: sentences(project.work[0] ?? project.scope)[0],
    industry: project.industry,
    status: projectStatusLabel[project.status],
    chips: project.technologies.slice(0, 3),
    needs: needs.filter((item) => (item.examples as readonly string[]).includes(project.id)).map((item) => item.id),
    project,
  }));
  const filters = needs
    .filter((item) => cards.some((card) => card.needs.includes(item.id)))
    .slice(0, 4)
    .map((item) => ({ id: item.id as string, label: item.need }));
  return {
    cards,
    filters: [{ id: "all", label: "All" }, ...filters],
    allStudies: picked.every((project) => project.kind === "practice"),
    total: stats.projects,
    link: { label: `See all ${stats.projects} projects and studies`, href: "/work" },
  };
}
export type SelectedWork = ReturnType<typeof selectedWork>;
