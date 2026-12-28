import { formatLongDay } from "@/lib/workspace/format";

type CalendarDate = string | Date;
type Schedule = {
  status: string;
  targetAt: CalendarDate | null;
  previousTargetAt?: CalendarDate | null;
  isEstimate?: boolean;
};

const states: Record<string, string> = {
  planned: "Planned",
  active: "In progress",
  awaiting_review: "Awaiting client",
  blocked: "Blocked",
  completed: "Completed",
};

/** Inputs from a date picker are calendar days, stored at UTC midnight. */
export function parseTarget(day: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith("0000-")) return null;
  const date = new Date(day);
  return Number.isFinite(date.valueOf()) && day === date.toISOString().slice(0, 10) ? date : null;
}

export function calendarDay(value: CalendarDate | null | undefined) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

/** Compare the commitment day to today's date in the project's time zone.
 * Never convert the date-only commitment to a local timestamp. */
export function milestoneSummary(milestone: Schedule, timeZone = "UTC", now = new Date()) {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const target = calendarDay(milestone.targetAt);
  const done = milestone.status === "completed";
  const delayed = !done && !!target && target < today;
  const revised = !!milestone.previousTargetAt && calendarDay(milestone.previousTargetAt) !== target;
  const prefix = milestone.isEstimate
    ? delayed
      ? "Estimated for"
      : "Estimate"
    : delayed
      ? "Was due"
      : done
        ? "Target"
        : "Due";
  return {
    label: delayed ? "Delayed" : (states[milestone.status] ?? "Planned"),
    date: target ? `${prefix} ${formatLongDay(target)}` : null,
    delayed,
    revised,
  };
}
