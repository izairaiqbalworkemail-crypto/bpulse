import { bookingUrl } from "@/content/booking";
import { ladder, ladderPrices, money } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { closeStages } from "@/content/process";
import { needs } from "@/content/capabilities";
import { afterCopy } from "@/content/home";
import { getProject, projects, projectStatusLabel } from "@/content/projects";
import { slicePage } from "@/content/slice";
import { readAfter, readSpecimen } from "@/content/read";
import { getSpecialist, specialists } from "@/content/specialists";

/*
  Landing 6. Every figure, price, date and sample sentence on the page is
  derived here from the content modules. The only hand-written lines are the
  page's own copy and the sample scope and update items, which the artefact
  graphic labels as sample content.
*/

const rung = (id: string) => ladder.find((item) => item.id === id) ?? ladder[0];
const sentences = (text: string) => text.match(/[^.]+\./g)?.map((part) => part.trim()) ?? [text];

export const heroCopy = {
  headline: ["A working feature,", "live in two weeks."],
  sentence:
    "One part of your product, in production and yours to show, at a fixed price. Senior engineers write the scope before any code.",
  question: "What are you building?",
  hint: "Pick the closest",
  primary: { label: "Get this plan reviewed, free", href: "/read" },
  secondary: { label: "Book a call", href: bookingUrl ?? "/contact?way=call", external: Boolean(bookingUrl) },
  reassurance: `${rung("read").price}. A written reply within ${rung("read").meter.toLowerCase()}. No call needed.`,
  planNote: "A typical starting plan, confirmed in writing after the free review.",
} as const;

export type HeroOffer = { text: string; until: string; href: string } | null;

export function heroOffer(now: Date): HeroOffer {
  const offer = activeOffer(now);
  if (!offer) return null;
  return {
    text: `Launch offer: ${offer.percent}% off every paid engagement`,
    until: `until ${offerEndLabel(offer)}`,
    href: "/pricing",
  };
}

export type HeroFact = { value: string; label: string; href: string };

export const heroFacts: HeroFact[] = [
  { value: String(specialists.length), label: "public team profiles", href: "/team" },
  {
    value: String(projects.filter((project) => project.status === "study").length),
    label: "engineering studies",
    href: "/work",
  },
  { value: rung("read").price, label: "first written review", href: "/read" },
  { value: `From ${money(ladderPrices.session)}`, label: "published prices", href: "/pricing" },
];

/* ── The artefact sequence ─────────────────────────────────────────────── */

export type ArtefactData = ReturnType<typeof artefacts>;

export function artefacts(now: Date) {
  const read = rung("read");
  const slice = rung("slice");
  const sliceOffer = offerPrice("slice", now);
  const offer = activeOffer(now);
  const told = sentences(readSpecimen.told.body);
  const handover = closeStages.find((stage) => stage.id === "handover");
  const build = closeStages.find((stage) => stage.id === "build");

  return {
    steps: [
      { when: "Day 0", what: "You send a short brief" },
      { when: `Within ${read.meter.toLowerCase()}`, what: "A written reply, free" },
      { when: "Before any code", what: "Scope and a fixed price" },
      { when: "Every week", what: "A written update" },
      { when: "At the end", what: "Handover. It is yours." },
    ],
    brief: {
      title: "Your brief",
      to: "To the studio",
      /* The sample read's own "what you told us". */
      text: told.join(" "),
      note: "No repository, spec or budget needed",
    },
    reply: {
      title: "Written reply",
      heading: readSpecimen.title,
      label: readSpecimen.look.label,
      items: [...readSpecimen.look.items],
      notLabel: readSpecimen.not.label,
      not: sentences(readSpecimen.not.body).slice(0, 2).join(" "),
      by: sentences(readAfter.steps[1])[0].replace(/ and sends it to you\.$/, "."),
      price: read.price,
      meter: read.meter,
    },
    scope: {
      title: "Scope and price",
      versions: ["v1", "v2", "v3"],
      heading: "First release to production",
      inScope: [
        "Production environment and release path",
        "Sign-in flow documented and tested",
        "Staging and production brought in line",
      ],
      outLabel: "Not in this scope",
      out: "New features, written up for a later version",
      engagement: slice.name,
      meter: slice.meter,
      price: sliceOffer ? sliceOffer.offer : slice.price,
      was: sliceOffer ? sliceOffer.original : null,
      offer: offer ? `Launch offer, ${offer.percent}% off` : null,
      fixed: "Fixed price",
      agreed: "Agreed in writing before any code",
    },
    update: {
      title: "Weekly update",
      week: "Week 1 of 2",
      count: "Update 1 of 2",
      receive: build ? sentences(build.receive)[0] : "Weekly written updates.",
      done: ["Production environment is live", "Release path written down", "Sign-in flow covered by tests"],
      next: "Staging and production drift report",
      days: 10,
      daysDone: 5,
    },
    handover: {
      title: "Handover",
      /* "Runbook, credentials transfer, training. Then we revoke what we held." */
      rows: [
        { item: "Repository", state: "Yours from the first commit" },
        { item: "Runbook", state: "Delivered" },
        { item: "Credentials", state: "Transferred" },
        { item: "Training", state: "Done with your team" },
        { item: "Our access", state: "Revoked" },
      ],
      line: handover ? sentences(handover.happens).slice(2, 3).join(" ") : "",
      shipped: "Shipped",
    },
  };
}

/* ── The starting plans ────────────────────────────────────────────────── */

/** The visitor's words for each need in `capabilities.ts`, in the order shown. */
const starts: Record<string, string> = {
  "new-product": "New product",
  ai: "AI feature",
  existing: "Stalled build",
  systems: "Hard problem",
  run: "Live product",
};

type Step = { when: string; what: string };
type Span = Step & { units: number; open?: boolean };

/**
 * What happens, and when, for each first engagement. Every line restates the
 * published terms in ladder.ts, slice.ts and process.ts; nothing is added.
 */
const paths: Record<string, { before?: Step; span: Span; end: Step }> = {
  slice: {
    before: { when: "Before we start", what: "One agreed slice, in writing" },
    span: { when: rung("slice").meter, what: "We build it", units: 10 },
    end: { when: "End of week two", what: "In production, yours to show" },
  },
  check: {
    span: { when: rung("check").meter, what: "Inside your repository", units: 5 },
    end: { when: "Day five", what: "A written verdict: keep, repair or rebuild" },
  },
  session: {
    span: { when: rung("session").meter, what: "With a senior engineer, on your problem", units: 1 },
    end: { when: "When you leave", what: "A written scope and a range" },
  },
  standing: {
    span: { when: "Month to month", what: "Named people keep it running", units: 3, open: true },
    end: { when: "Any month", what: sentences(afterCopy.cancel)[0].replace(/\.$/, "") },
  },
};

/** The studio's own products are not shown as proof of client-style work. */
const ownProducts = new Set(["relay", "clipdesk", "breakthrough-pulse"]);

export type Plan = ReturnType<typeof plans>[number];

export function plans(now: Date) {
  const read = rung("read");
  const offer = activeOffer(now);
  return needs
    .filter((need) => starts[need.id] && paths[need.ladderId])
    .map((need) => {
      const step = rung(need.ladderId);
      const reduced = offerPrice(step.id, now);
      const path = paths[need.ladderId];
      const people = need.people.slice(0, 3).map(getSpecialist);
      const project = getProject(need.examples.find((id) => !ownProducts.has(id)) ?? need.examples[0]);
      return {
        id: need.id,
        label: starts[need.id],
        engagement: step.name,
        href: step.href,
        receive: step.id === "slice" ? sentences(slicePage.dek).slice(-1)[0] : sentences(step.body)[0],
        meter: step.meter,
        credit: step.id === "standing" ? sentences(afterCopy.cancel)[0] : step.credit,
        price: reduced ? reduced.offer : step.price,
        was: reduced ? reduced.original : null,
        offer: reduced && offer ? `Launch offer, ${offer.percent}% off` : null,
        steps: [
          { when: "Day 0", what: "Your brief" },
          { when: read.meter, what: "Free written review" },
          ...(path.before ? [path.before] : []),
        ] as Step[],
        span: path.span,
        end: path.end,
        people: people.map((person) => ({ id: person.id, name: person.name, role: person.role, href: "/team/" + person.id })),
        project: {
          id: project.id,
          name: project.name,
          status: projectStatusLabel[project.status],
          line: project.challenge,
          href: "/work/" + project.lotSlug,
        },
      };
    });
}
