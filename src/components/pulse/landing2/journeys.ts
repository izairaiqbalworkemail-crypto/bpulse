/**
 * The three client journeys on the first screen. Each tab names the visitor's
 * situation; the headline is the promise. Ids match `homePaths`.
 */
export const journeys = [
  {
    id: "new-product",
    tab: "An idea to build",
    headline: ["From rough idea", "to shipped product."],
    line: "Bring the idea. Senior engineers write the scope, build it and hand everything over, at a published fixed price.",
    chips: ["Brief", "Written scope", "Build", "Shipped"],
  },
  {
    id: "existing",
    tab: "A build that stalled",
    headline: ["Get your stalled", "build shipped."],
    line: "We read your code, find what is holding the release back and help your team ship the next version.",
    chips: ["Your code", "Review", "Repair", "Shipped"],
  },
  {
    id: "ai",
    tab: "AI on real data",
    headline: ["Put AI to work", "on real data."],
    line: "We build AI into the tools your team already uses, test it on real cases and keep people in charge.",
    chips: ["Real data", "Model", "Person approves", "Shipped"],
  },
] as const;

export type Journey = (typeof journeys)[number];
export type JourneyId = Journey["id"];

export const journeyFor = (id: string): Journey =>
  journeys.find((journey) => journey.id === id) ?? journeys[0];

/** The one primary action, worded the same everywhere. */
export const PRIMARY_ACTION = "Get a free project review";
