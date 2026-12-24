/**
 * The planning model behind the MVP cost calculator.
 *
 * It uses only the published prices in `src/content/ladder.ts`. It never
 * quotes a project: it names the published engagement a scope starts with
 * and, for a full build, a position inside the published band. The page
 * shows these assumptions beside the result.
 */
import { ladderPrices, money } from "@/content/ladder";

export type Existing = "none" | "some" | "stalled";
export type Features = "one" | "few" | "several";

export type EstimateInput = {
  existing: Existing;
  features: Features;
  /** Subset of "accounts", "payments", "api", "ai". */
  integrations: string[];
  deadline: boolean;
};

export type Estimate = {
  /** The published engagement the scope starts with. */
  firstStep: { name: string; price: string; href: string; why: string };
  /** A position inside the published full-project band, or null when one
   * engagement is the whole job. */
  range: { low: number; high: number } | null;
  assumptions: string[];
};

/** How much of the published band each scope size occupies. */
const FEATURE_WEIGHT: Record<Features, number> = { one: 1, few: 2, several: 3.5 };
const INTEGRATION_WEIGHT = 0.35;
const DEADLINE_WEIGHT = 0.25;

const roundTo500 = (n: number) => Math.round(n / 500) * 500;
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

const assumptions = [
  `The First Slice is one working feature in production in two weeks for ${money(ladderPrices.slice)}.`,
  `A full project is a fixed scope between ${money(ladderPrices.closeMin)} and ${money(ladderPrices.closeMax)}.`,
  "Each integration (accounts, payments, a third-party API, AI) adds scope and time.",
  "A hard deadline compresses the same work, so it adds cost.",
  "This is a planning range, not a quote. The number for your matter is written before any code.",
];

/** A position inside the published band, clamped to it. */
function bandFor(input: EstimateInput): { low: number; high: number } {
  const weight =
    FEATURE_WEIGHT[input.features] +
    INTEGRATION_WEIGHT * input.integrations.length +
    (input.deadline ? DEADLINE_WEIGHT : 0);
  const low = clamp(
    roundTo500(ladderPrices.slice * weight),
    ladderPrices.closeMin,
    ladderPrices.closeMax,
  );
  const high = clamp(roundTo500(low * 1.6) + 500, low, ladderPrices.closeMax);
  return { low, high };
}

export function estimateMvpCost(input: EstimateInput): Estimate {
  // An existing codebase that will not ship is read before anything is quoted.
  if (input.existing === "stalled") {
    return {
      firstStep: {
        name: "The Check",
        price: money(ladderPrices.check),
        href: "/check",
        why: "Five days inside the repository, and a written verdict of keep, repair or rebuild.",
      },
      range: bandFor(input),
      assumptions,
    };
  }

  // One feature is one First Slice. It is a fixed published price, so no
  // range is invented for it.
  if (input.features === "one") {
    return {
      firstStep: {
        name: "The First Slice",
        price: money(ladderPrices.slice),
        href: "/first-slice",
        why: "One thing that works, in production, in two weeks. A beginning, not a finish.",
      },
      range: null,
      assumptions,
    };
  }

  // Several features are a full build, and it starts with a written scope.
  return {
    firstStep: {
      name: "The Session",
      price: money(ladderPrices.session),
      href: "/session",
      why: "Ninety minutes with a senior engineer to turn the scope into a written price.",
    },
    range: bandFor(input),
    assumptions,
  };
}