import type { Lot, Specialist } from "@/content/types";
import { creditsFor } from "@/content/credits";
import { getLot } from "@/content/lots";
import { assignedCrew, lotStatus } from "@/lib/assignment";
import { verifiedFigures } from "@/lib/lot-trace";

/**
 * The order the work is shown in, on the index and in the next-case link.
 * The data file keeps its own order; this is the edit.
 */
export const workOrder: Lot[] = [
  "sully",
  "deepidv",
  "myusta",
  "mythos-archive",
  "wearmeout",
  "fullscript",
  "sba504",
  "evidero",
  "clearance",
].map(getLot);

export function nextCase(lot: Lot): Lot {
  const at = workOrder.findIndex((item) => item.slug === lot.slug);
  return workOrder[(at + 1) % workOrder.length];
}

export function previousCase(lot: Lot): Lot {
  const at = workOrder.findIndex((item) => item.slug === lot.slug);
  return workOrder[(at - 1 + workOrder.length) % workOrder.length];
}

export function host(url: string | undefined): string {
  return (url ?? "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

export type CaseCredit = {
  person: Specialist;
  /** What they did on this product, from their own profile, where it says. */
  line: string | null;
  /** Their capability on the engagement. */
  capability: string | undefined;
  lead: boolean;
};

/**
 * Everyone on a case: the named owner first, then everyone whose published
 * profile names the client. The line is the one from their own profile.
 */
export function caseCredits(lot: Lot): CaseCredit[] {
  const lines = new Map(creditsFor(lot).map((c) => [c.person.id, c.line]));
  const out: CaseCredit[] = assignedCrew(lot).map((row) => ({
    person: row.person,
    line: lines.get(row.person.id) ?? null,
    capability: row.capability,
    lead: row.lead,
  }));
  const seen = new Set(out.map((c) => c.person.id));
  for (const credit of creditsFor(lot)) {
    if (seen.has(credit.person.id)) continue;
    out.push({
      person: credit.person,
      line: credit.line,
      capability: undefined,
      lead: false,
    });
  }
  return out;
}

export function statusOf(lot: Lot): string | null {
  const status = lotStatus(lot);
  if (!status) return null;
  return status === "LIVE" ? "Live" : status;
}

/** Client-published figures only, with a readable label. */
export function figuresOf(lot: Lot): { value: string; label: string }[] {
  return verifiedFigures(lot).map((row) => {
    const match = row.value.match(/^(\S*\d\S*)\s+(.*)$/);
    if (match) {
      const rest = match[2];
      return {
        value: match[1],
        label: row.label === "Reach" ? rest : `${row.label.toLowerCase()} ${rest}`,
      };
    }
    return { value: row.value, label: row.label.toLowerCase() };
  });
}

const HIDE = new Set(["Client", "Status"]);

/** The remaining particulars on file: scope, stack, platform, constraint. */
export function particularsOf(lot: Lot): { label: string; value: string }[] {
  const figures = new Set(verifiedFigures(lot).map((row) => row.label));
  return lot.dataLines.filter(
    (row) => !HIDE.has(row.label) && !figures.has(row.label),
  );
}

/** One value from the particulars, by its label. */
export function lineOf(lot: Lot, label: string): string | null {
  return lot.dataLines.find((row) => row.label === label)?.value ?? null;
}

/** "Astro · Sanity · Vercel" as separate words. */
export function split(value: string | null): string[] {
  return (value ?? "")
    .split(/\s*[·]\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function firstNames(credits: CaseCredit[]): string {
  return credits.map((credit) => credit.person.name.split(" ")[0]).join(", ");
}
