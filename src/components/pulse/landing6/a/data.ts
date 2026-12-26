import { needs } from "@/content/capabilities";
import { suggestCopy } from "@/content/home";
import { stats } from "@/content/knowledge";
import { ladder, ladderPrices, money } from "@/content/ladder";
import { offerPrice, offerText } from "@/content/launch-offer";
import { pricingIncluded, pricingQuestions } from "@/content/pricing";
import { closeStages } from "@/content/process";
import { projects, projectStatusLabel, type ProjectEntry } from "@/content/projects";
import { readSpecimen } from "@/content/read";
import { slicePage } from "@/content/slice";
import { getSpecialist } from "@/content/specialists";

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

/** "What is stuck." is the question the studio's own intake asks (home.ts). */
export const situationHead = { title: suggestCopy.heading.replace(/^(\S+ \S+) /, "$1|").split("|") };

export type SituationId = "idea" | "stalled" | "ai";
export type Situation = {
  id: SituationId;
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
      short: "Idea",
      say: "I have an idea. Nothing has shipped.",
      wrong: "Every new request bends the plan. No version is written down.",
      instead: "Scope is written and priced first. New ideas go into the next version.",
      link: { label: "See the First Slice: one working thing in production", href: need("new-product").href },
      meter: step("slice").meter,
    },
    {
      id: "stalled",
      short: "Stalled build",
      say: "The build stalled near the finish.",
      wrong: "Staging works. The release depends on a checklist in one person’s head.",
      instead: "We read the repository, report in writing, then build a release path with a rollback.",
      link: { label: "See how we ship the last twenty percent", href: need("existing").href },
      meter: step("check").meter,
    },
    {
      id: "ai",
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

const sentenceCase = (text: string) => text.charAt(0) + text.slice(1).toLowerCase();

export function deliverables(now: Date) {
  const read = step("read");
  const slice = priced("slice", now);
  const build = stage("build");
  const handover = stage("handover");
  const change = sentences(pricingQuestions[1].a);
  return {
    /* "Scope is locked and versioned. Every change is priced and re-signed before we do it. Nothing moves on a handshake." */
    title: change[2],
    lede: change.slice(0, 2).join(" "),
    /* The one note that says what these cards are. */
    sample: "These are samples. The reply is the read we publish, with the company redacted.",
    reply: {
      when: `Within ${read.meter.toLowerCase()}`,
      title: "Written reply",
      /* The published sample read, as written in read.ts. */
      heading: readSpecimen.title,
      lookLabel: sentenceCase(readSpecimen.look.label),
      look: [...readSpecimen.look.items],
      notLabel: sentenceCase(readSpecimen.not.label),
      not: sentences(readSpecimen.not.body).slice(0, 2).join(" "),
      foot: read.name,
      price: read.price,
    },
    scope: {
      when: "Before any code",
      title: "Written scope",
      versions: ["v1", "v2", "v3"],
      /* The First Slice's own inclusions and exclusions, from slice.ts. */
      inLabel: "In scope",
      in: slicePage.in.slice(0, 2),
      outLabel: "Not in scope",
      out: slicePage.out[1],
      change: "Change order, priced and re-signed",
      foot: slice.name,
      fixed: "Fixed price",
      price: slice.price,
      was: slice.was,
    },
    people: {
      when: "With the scope",
      title: "Named engineers",
      /* The first two people the new-product need names, as their public profiles have them. */
      who: need("new-product").people.slice(0, 2).map(getSpecialist),
      line: build ? sentences(build.happens)[0] : "",
      all: `All ${stats.people} profiles`,
      href: "/team",
    },
    updates: {
      when: "Every week of the build",
      title: "Written update",
      week: "Week 1 of 2",
      /* The three things the sample read said it would look at, one in each state. */
      findings: [
        { text: "A production environment exists", state: "Closed", tone: "mint" },
        { text: "The auth wiring is written down", state: "Open", tone: "blue" },
        { text: "Staging and production drift", state: "Deferred", tone: "mute" },
      ],
      line: build ? sentences(build.happens)[1] : "",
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
      note: `The full project is ${close.name}: ${close.price}.`,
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

export const flowHead = {
  title: "Brief, scope, build, handover.",
  lede: "What we do, what you do, what it costs.",
};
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
  industry: string;
  status: string;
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
    industry: project.industry,
    status: projectStatusLabel[project.status],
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
    /* Said once, here, for the whole gallery. */
    head: {
      title: "Studies, not client work.",
      lede: "Each starts from one problem and describes an approach to it. Pick the one closest to yours.",
    },
    total: stats.projects,
    link: { label: `See all ${stats.projects} projects and studies`, href: "/work" },
  };
}
export type SelectedWork = ReturnType<typeof selectedWork>;
