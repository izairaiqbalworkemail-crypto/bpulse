import { ladder, type LadderRung } from "@/content/ladder";
import { pricingRoute } from "@/content/pricing";
import { closeStages } from "@/content/process";
import { slicePage } from "@/content/slice";

/**
 * The published offers, arranged for comparison. Nothing here is new copy:
 * every value is read from a content file, and the source field is named
 * beside it. Prices and durations always come from `ladder`.
 */

export type OfferId = LadderRung["id"];

type StageId = (typeof closeStages)[number]["id"];

function stage(id: StageId) {
  return closeStages.find((item) => item.id === id)!;
}

/** "You receive", per offer. */
const receives: Record<OfferId, string> = {
  // closeStages[read].receive
  read: stage("read").receive,
  // closeStages[session].receive
  session: stage("session").receive,
  // closeStages[discovery].receive (the stage the Check buys)
  check: stage("discovery").receive,
  // slicePage.in, the first two lines
  slice: `${slicePage.in[0]} ${slicePage.in[1]}`,
  // closeStages[handover].receive (what a full project ends with)
  close: stage("handover").receive,
  // closeStages[standing].receive
  standing: stage("standing").receive,
};

export type OfferRow = LadderRung & {
  /** pricingRoute[].if, matched on href: the situation this offer starts from. */
  need: string;
  receive: string;
};

export const offerRows: readonly OfferRow[] = ladder.map((row) => ({
  ...row,
  need: pricingRoute.find((route) => route.href === row.href)?.if ?? "",
  receive: receives[row.id],
}));

export function offerRow(id: OfferId) {
  return offerRows.find((row) => row.id === id)!;
}

/**
 * The engagement in four steps. The words are the homepage's own
 * (src/components/pulse/Path.tsx); the offers under each step are the ones
 * that page lists for it.
 */
export const pathSteps: readonly {
  id: string;
  title: string;
  body: string;
  holds: string;
  offers: readonly OfferId[];
}[] = [
  {
    id: "tell",
    title: "Tell us",
    body: "Describe what you are building, or what is stuck. A named engineer reads it and writes back within one business day.",
    holds: "A written read of your situation",
    offers: ["read"],
  },
  {
    id: "scope",
    title: "Agree the scope",
    body: "Ninety minutes on your actual problem, or five days inside your repository. You leave with the scope and the price in writing.",
    holds: "A written scope and a fixed price",
    offers: ["session", "check"],
  },
  {
    id: "build",
    title: "Build in the open",
    body: "The people named on the scope do the work. You follow progress, findings and documents in your own client workspace.",
    holds: "Working software, in production",
    offers: ["slice", "close"],
  },
  {
    id: "own",
    title: "Own it, or keep us on",
    body: "The repository, the notes and the release process are yours. If you want the same people to stay on after launch, they do.",
    holds: "The handover, and a team on call",
    offers: ["standing"],
  },
];
