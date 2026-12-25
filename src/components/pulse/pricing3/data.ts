import { offerRows, type OfferId } from "@/components/pulse/engage/offers";
import { bookingUrl } from "@/content/booking";
import { activeOffer, offerEndLabel, offerText } from "@/content/launch-offer";
import { pricingIncluded } from "@/content/pricing";
import { closeStages } from "@/content/process";
import { secondChairTiers } from "@/content/second-chair";
import { sessionPage, slicePage } from "@/content/slice";

/**
 * Everything the pricing remake shows, shaped for its components.
 * No price is typed here. Each one is the published string from
 * `ladder.ts`, with the launch offer applied by `offerText` while it runs.
 */

export type Price = {
  /** The published price, struck, while the offer runs. Null otherwise. */
  was: string | null;
  /** The price to pay today. */
  now: string;
  /** "per month", set apart from the figures. */
  per: string | null;
  /** Two figures ("$12,600 to $66,500"), set smaller. */
  long: boolean;
};

export type Tone = "mint" | "mist" | "coral" | "blue";

export type Step = {
  id: OfferId;
  name: string;
  /** The situation this engagement starts from. */
  need: string;
  price: Price;
  meter: string;
  /** Three things the client receives. */
  gets: readonly [string, string, string];
  body: string;
  credit: string;
  href: string;
  tone: Tone;
  next: { name: string; price: Price } | null;
};

const PER = /\s+per month$/;

export function priceOf(published: string): Price {
  const reduced = offerText(published);
  const strip = (value: string) => value.replace(PER, "");
  return {
    was: reduced ? strip(published) : null,
    now: strip(reduced ?? published),
    per: PER.test(published) ? "per month" : null,
    long: /\sto\s/.test(published),
  };
}

const check = closeStages.find((stage) => stage.id === "discovery")!;
const included = pricingIncluded.items;
const tier = (id: string) => secondChairTiers.find((item) => item.id === id)!;
const first = (value: string) => value.split(/[,.]/)[0]!.trim();

/**
 * Three things received, per engagement. Each is a published line, or one
 * clause of a published line, with its source named.
 */
const gets: Record<OfferId, readonly [string, string, string]> = {
  // ladder.read.body, its three clauses
  read: [
    "What we think is happening",
    "What we would look at",
    "What we could not tell from your description",
  ],
  // sessionPage.in
  session: [sessionPage.in[0]!, sessionPage.in[1]!, sessionPage.in[2]!],
  // closeStages[discovery].receive, its three clauses
  check: (() => {
    const [a, b, c] = check.receive.replace(/\.$/, "").split(/,\s+(?:and\s+)?/);
    const cap = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
    return [cap(a!), cap(b!), cap(c!)] as const;
  })(),
  // slicePage.in
  slice: [slicePage.in[0]!, slicePage.in[1]!, slicePage.in[2]!],
  // pricingIncluded.items
  close: [included[0]!, included[2]!, included[6]!],
  // secondChairTiers: on-call meter, second-chair body, and the closing term
  standing: [first(tier("on-call").meter), first(tier("second-chair").body), "Cancel any month"],
};

const tones: Record<OfferId, Tone> = {
  read: "mint",
  session: "mist",
  check: "coral",
  slice: "mint",
  close: "blue",
  standing: "coral",
};

/** The short label on each choice in the finder. */
const short: Partial<Record<OfferId, string>> = { read: "Not sure yet" };

export function buildSteps(): Step[] {
  return offerRows.map((row, index) => {
    const after = offerRows[index + 1];
    return {
      id: row.id,
      name: row.name,
      need: short[row.id] ?? row.need,
      price: priceOf(row.price),
      meter: row.meter,
      gets: gets[row.id],
      body: row.body,
      credit: row.credit,
      href: row.href,
      tone: tones[row.id],
      next: after ? { name: after.name, price: priceOf(after.price) } : null,
    };
  });
}

export type Tier = {
  id: string;
  name: string;
  price: Price;
  meter: string;
  body: string;
  /** The largest team this tier covers. */
  seats: number;
};

const seats: Record<string, number> = { "on-call": 1, "second-chair": 3, team: 8 };

/** The three monthly tiers. Handover and the audit are named beside them. */
export function buildTiers(): Tier[] {
  return secondChairTiers
    .filter((item) => item.id in seats)
    .map((item) => ({
      id: item.id,
      name: item.name,
      price: priceOf(item.price),
      meter: item.meter,
      body: item.body.replace(/\s*Cancel any month\.$/, ""),
      seats: seats[item.id]!,
    }));
}

export function offerNote() {
  const offer = activeOffer();
  if (!offer) return null;
  return {
    percent: offer.percent,
    line: `Launch offer: ${offer.percent}% off, agreed before ${offerEndLabel(offer)}`,
  };
}

/** The owner's scheduling link when it is set, the contact page until then. */
export const book = {
  href: bookingUrl ?? "/contact",
  external: Boolean(bookingUrl),
  label: "Book a call",
} as const;
