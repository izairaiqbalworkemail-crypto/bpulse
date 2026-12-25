import { ladder } from "@/content/ladder";

const read = ladder[0];

/** The free review in one line, built from the published ladder. */
export const reviewLine = `${read.price}. A written reply within ${read.meter.toLowerCase()}. ${read.credit}`;

/** Each rung in plain words. The first four match the live homepage. */
export const plainRung: Record<string, string> = {
  read: "Project review",
  session: "Plan your build",
  check: "Review your code",
  slice: "Ship a first feature",
  close: "Build the full product",
  standing: "Support after launch",
};

export type OfferPrices = Record<string, { original: string; offer: string } | null>;
export type OfferView = { percent: number; endLabel: string; prices: OfferPrices } | null;
