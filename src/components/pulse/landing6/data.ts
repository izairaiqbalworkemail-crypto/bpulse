import { bookingUrl } from "@/content/booking";
import { ladder, ladderPrices, money } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { needs } from "@/content/capabilities";
import { aboutWhat } from "@/content/about";
import { afterCopy } from "@/content/home";
import { getProject, projects, projectStatusLabel } from "@/content/projects";
import { slicePage } from "@/content/slice";
import { getSpecialist, specialists } from "@/content/specialists";

/*
  Landing 6. Every figure, price and date on the page is derived here from
  the content modules. The hand-written lines are the page's own copy.
*/

const rung = (id: string) => ladder.find((item) => item.id === id) ?? ladder[0];
const sentences = (text: string) => text.match(/[^.]+\./g)?.map((part) => part.trim()) ?? [text];

export const heroCopy = {
  headline: ["A working feature,", "live in two weeks."],
  /* The First Slice in its own published words, then the rule that comes before it. */
  sentence: `${rung("slice").body} The scope is written before any code.`,
  question: "What are you building?",
  primary: { label: "Get this plan reviewed, free", href: "/read" },
  secondary: { label: "Book a call", href: bookingUrl ?? "/contact?way=call", external: Boolean(bookingUrl) },
  reassurance: `${rung("read").price}. A written reply within ${rung("read").meter.toLowerCase()}. No call needed.`,
  place: aboutWhat.heading,
  planHead: "Where we would start",
  planNote: "A typical start, not a quote. The number for your work is written after the free review.",
  people: "People whose work fits",
  study: "The closest study",
  margin: "Rev. 3. Locked before any code.",
} as const;

export type HeroOffer = { text: string; href: string } | null;

/** The launch offer, said once, as a sentence. Null when it is not running. */
export function heroOffer(now: Date): HeroOffer {
  const offer = activeOffer(now);
  if (!offer) return null;
  return {
    text: `Until ${offerEndLabel(offer)}, every paid engagement is ${offer.percent}% off.`,
    href: "/pricing",
  };
}

export type HeroFact = { value: string; label: string; href: string };

export const heroFacts: HeroFact[] = [
  { value: String(specialists.length), label: "people with public profiles", href: "/team" },
  {
    value: String(projects.filter((project) => project.status === "study").length),
    label: "engineering studies",
    href: "/work",
  },
  { value: rung("read").price, label: "the first written reply", href: "/read" },
  { value: `From ${money(ladderPrices.session)}`, label: "every price published", href: "/pricing" },
];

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
          line: sentences(project.challenge)[0],
          href: "/work/" + project.lotSlug,
        },
      };
    });
}
