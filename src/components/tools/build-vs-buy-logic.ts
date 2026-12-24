/**
 * The planning model behind the build-versus-buy calculator.
 *
 * Every input is the buyer's own. The defaults are examples, labelled as such
 * on the page, and nothing here is a market benchmark. The model compares
 * three ways to get the same scope: hire engineers, commission a studio, or
 * buy a product that covers part of it.
 *
 * The arithmetic is deliberately simple and inspectable. The assumptions are
 * listed beside the result so a reader can disagree with them.
 */

export type BuildBuyInput = {
  /** Engineers to hire for the build. */
  teamSize: number;
  /** Fully loaded annual cost per engineer, in US dollars. */
  engineerCost: number;
  /** Months from starting to hire to a productive engineer. */
  hireMonths: number;
  /** Months the build takes once the team is in place. */
  projectMonths: number;
  /** The studio's fixed price for the same scope, in US dollars. */
  agencyQuote: number;
  /** The buyer's own management time, in hours per week. */
  managementHours: number;
  /** The blended hourly cost of that management time. */
  managementRate: number;
  /** Annual license cost of the product, in US dollars. */
  buyAnnual: number;
  /** Months to configure the product before it is usable. */
  buySetupMonths: number;
  /** How much of the scope the product covers, 0–100. */
  buyCoverage: number;
  /** The period the comparison covers, in months. */
  horizonMonths: number;
};

export type Option = {
  id: "hire" | "studio" | "buy";
  name: string;
  /** Total cost over the horizon, in US dollars. */
  total: number;
  /** Total cost divided by the share of the scope it actually covers. */
  costPerScope: number;
  /** Months until the buyer has something usable. */
  monthsToValue: number;
  /** The share of the scope the option covers, 0–1. */
  coverage: number;
  /** One line explaining the number. */
  note: string;
};

export type BuildBuyResult = {
  options: Option[];
  /** The cheapest option per unit of scope. */
  cheapest: Option;
  /** The fastest option to a usable product. */
  fastest: Option;
  /** The month the hire option overtakes the studio, or null. */
  breakEvenMonth: number | null;
  assumptions: string[];
  excluded: string[];
};

const MONTHS = 12;

const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, Number.isFinite(n) ? n : low));

const round = (n: number) => Math.round(n);

/** Management time costs the same in every option; the studio runs more of it. */
const OVERSIGHT = { hire: 1, studio: 0.5, buy: 0.75 } as const;

export function compareBuildBuy(input: BuildBuyInput): BuildBuyResult {
  const teamSize = clamp(Math.round(input.teamSize), 1, 20);
  const engineerCost = clamp(input.engineerCost, 0, 1_000_000);
  const hireMonths = clamp(input.hireMonths, 0, 24);
  const projectMonths = clamp(input.projectMonths, 1, 60);
  const agencyQuote = clamp(input.agencyQuote, 0, 10_000_000);
  const managementHours = clamp(input.managementHours, 0, 80);
  const managementRate = clamp(input.managementRate, 0, 1_000);
  const buyAnnual = clamp(input.buyAnnual, 0, 10_000_000);
  const buySetupMonths = clamp(input.buySetupMonths, 0, 24);
  const buyCoverage = clamp(input.buyCoverage, 1, 100) / 100;
  const horizon = clamp(Math.round(input.horizonMonths), 3, 60);

  const months = Math.min(horizon, projectMonths + hireMonths);
  const managementMonths = Math.min(horizon, projectMonths);

  const managementCost = (factor: number) =>
    managementHours * 52 * (managementMonths / MONTHS) * managementRate * factor;

  const hireTotal =
    engineerCost * teamSize * (months / MONTHS) + managementCost(OVERSIGHT.hire);
  const studioTotal = agencyQuote + managementCost(OVERSIGHT.studio);
  const buyTotal =
    buyAnnual * (horizon / MONTHS) +
    managementCost(OVERSIGHT.buy) +
    // Setup is paid in the buyer's own time, not in license fees.
    buySetupMonths * (managementHours * 4.33) * managementRate;

  const options: Option[] = [
    {
      id: "hire",
      name: "Hire the team",
      total: round(hireTotal),
      costPerScope: round(hireTotal),
      monthsToValue: hireMonths + projectMonths,
      coverage: 1,
      note: `${teamSize} ${teamSize === 1 ? "engineer" : "engineers"} at ${usd(engineerCost)} a year for ${months} months, plus your own management time.`,
    },
    {
      id: "studio",
      name: "Commission a studio",
      total: round(studioTotal),
      costPerScope: round(studioTotal),
      monthsToValue: projectMonths,
      coverage: 1,
      note: `The fixed price for the scope, plus half the management time because the studio runs the work.`,
    },
    {
      id: "buy",
      name: "Buy a product",
      total: round(buyTotal),
      costPerScope: round(buyTotal / buyCoverage),
      monthsToValue: buySetupMonths,
      coverage: buyCoverage,
      note: `The license for ${horizon} months and the setup time, divided by the ${Math.round(
        buyCoverage * 100,
      )}% of the scope it covers.`,
    },
  ];

  const cheapest = [...options].sort((a, b) => a.costPerScope - b.costPerScope)[0];
  const fastest = [...options].sort((a, b) => a.monthsToValue - b.monthsToValue)[0];

  // The month the hire option's running cost passes the studio's fixed price.
  const monthlyHire =
    (engineerCost * teamSize) / MONTHS + managementHours * 52 * (managementRate / MONTHS) * OVERSIGHT.hire;
  const breakEvenMonth =
    monthlyHire > 0 && agencyQuote > 0
      ? Math.min(horizon, Math.ceil(agencyQuote / monthlyHire))
      : null;

  return {
    options,
    cheapest,
    fastest,
    breakEvenMonth,
    assumptions: [
      `The comparison covers ${horizon} months.`,
      `A hired engineer costs ${usd(engineerCost)} a year fully loaded, and it takes ${hireMonths} months to hire and ramp.`,
      `The build takes ${projectMonths} months once the team is in place.`,
      `The studio's fixed price for the same scope is ${usd(agencyQuote)}.`,
      `Your management time is ${managementHours} hours a week at ${usd(managementRate)} an hour. A studio runs more of it, so the model charges half; a product needs less, so it charges three quarters.`,
      `The product costs ${usd(buyAnnual)} a year and covers ${Math.round(buyCoverage * 100)}% of the scope, so its cost per unit of scope is divided by that share.`,
    ],
    excluded: [
      "Recruiting fees, benefits, equipment and attrition.",
      "Maintenance and the second year of a hired team's cost beyond the horizon.",
      "The value of the scope you do not get, or the cost of working around a product's gaps.",
      "The opportunity cost of your own time while you manage any of the three.",
      "Taxes, currency movement and payment terms.",
    ],
  };
}

/** A dollar amount with thousands separators. */
export function usd(n: number): string {
  return `$${round(n).toLocaleString("en-US")}`;
}