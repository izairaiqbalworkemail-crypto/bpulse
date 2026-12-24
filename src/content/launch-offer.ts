import { ladderPrices, money, type LadderRung } from "./ladder";

/**
 * The launch offer. One record, one percentage, the same for every client.
 * Offer prices are always computed from the published ladder, never typed.
 */
export const launchOffer = {
  headline: "Launch offer: 30% off every paid engagement",
  percent: 30,
  // Owner: move both dates to the real launch date before publishing.
  startsOn: "2026-12-24",
  endsOn: "2027-01-24",
  terms: [
    "Applies to engagements agreed in writing before the end date.",
    "The same for every client.",
    "Scope and inclusions are unchanged.",
  ],
} as const;

export type LaunchOffer = typeof launchOffer;

const DAY = 24 * 60 * 60 * 1000;

/** The offer while it runs (start of the first day to the end of the last, UTC). */
export function activeOffer(now: Date = new Date()): LaunchOffer | null {
  const start = Date.parse(launchOffer.startsOn + "T00:00:00Z");
  const end = Date.parse(launchOffer.endsOn + "T00:00:00Z") + DAY;
  const time = now.getTime();
  return time >= start && time < end ? launchOffer : null;
}

/** "24 January 2027" */
export function offerEndLabel(offer: LaunchOffer = launchOffer) {
  return new Date(offer.endsOn + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function discounted(amount: number, percent: number = launchOffer.percent) {
  return Math.round((amount * (100 - percent)) / 100);
}

/** The published amounts behind each paid rung: one number, or both ends of a band. */
const amounts: Record<LadderRung["id"], readonly number[]> = {
  read: [],
  session: [ladderPrices.session],
  check: [ladderPrices.check],
  slice: [ladderPrices.slice],
  close: [ladderPrices.closeMin, ladderPrices.closeMax],
  standing: [ladderPrices.standingMin, ladderPrices.standingMax],
};
const suffix: Partial<Record<LadderRung["id"], string>> = {
  standing: " per month",
};

/**
 * The published price and the offer price for one rung. Null for the free
 * Read, for an unknown rung, and whenever the offer is not running.
 */
export function offerPrice(
  ladderId: string,
  now: Date = new Date(),
): { original: string; offer: string } | null {
  const offer = activeOffer(now);
  const values = amounts[ladderId as LadderRung["id"]];
  if (!offer || !values || values.length === 0) return null;
  const tail = suffix[ladderId as LadderRung["id"]] ?? "";
  const format = (list: readonly number[]) => list.map(money).join(" to ") + tail;
  return {
    original: format(values),
    offer: format(values.map((value) => discounted(value, offer.percent))),
  };
}

/**
 * Any published price string with the offer applied to every dollar amount in
 * it ("$2,400 per month" becomes "$1,680 per month"). Null when the offer is
 * not running or the string carries no amount (the free Read).
 */
export function offerText(value: string, now: Date = new Date()): string | null {
  const offer = activeOffer(now);
  if (!offer || !/\$\d/.test(value)) return null;
  return value.replace(/\$([\d,]+)/g, (_, digits: string) =>
    money(discounted(Number(digits.replace(/,/g, "")), offer.percent)),
  );
}
