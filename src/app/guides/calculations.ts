export const cities = {
  London: "Europe/London",
  Berlin: "Europe/Berlin",
  "New York": "America/New_York",
  "San Francisco": "America/Los_Angeles",
  Toronto: "America/Toronto",
  Dubai: "Asia/Dubai",
  Singapore: "Asia/Singapore",
  Sydney: "Australia/Sydney",
};

export function sharedHours(
  city: keyof typeof cities,
  date: string,
  start: number,
  lahore: number
) {
  // These cities change clocks outside the selectable daytime shifts.
  // At 12:00 UTC all their local dates still match the date selected.
  const noon = Date.parse(date + "T12:00Z");
  if (!Number.isFinite(noon)) return null;
  const hour = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    hourCycle: "h23",
    timeZone: cities[city],
  }).format(noon);
  const offset = Number(hour) - 12;
  const first = Math.max(start - offset, lahore - 5);
  const last = Math.min(start + 8 - offset, lahore + 8 - 5);
  const format = (n: number) => String(n).padStart(2, "0") + ":00";
  const window = (n: number) => format(first + n) + "–" + format(last + n);
  const hours = Math.max(0, last - first);
  return {
    hours,
    city: hours ? window(offset) : "",
    lahore: hours ? window(5) : "",
  };
}

export function quoteTotal(base: number, extras: number, monthly: number) {
  return base + extras + 12 * monthly;
}

export function scoreCases(pass: number, partial: number, fail: number) {
  const count = pass + partial + fail;
  return count
    ? { count, score: ((2 * pass + partial) / (2 * count)) * 100 }
    : null;
}
