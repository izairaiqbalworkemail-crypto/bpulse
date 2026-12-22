import { creditsFor } from "@/content/credits";
import { lots } from "@/content/lots";
import type { Lot, Specialist } from "@/content/types";

export function firstNameOf(person: Specialist) {
  return person.name.split(" ")[0] ?? person.name;
}

/** Availability exactly as the profile states it. */
export function availabilityOf(person: Specialist) {
  return person.availability.charAt(0).toUpperCase() + person.availability.slice(1);
}

/**
 * The published project a profile entry belongs to, if there is one. The
 * match is the one the credits already make, read from the other side.
 */
export function caseForEntry(person: Specialist, line: string): Lot | null {
  for (const lot of lots) {
    const credit = creditsFor(lot).find((c) => c.person.id === person.id);
    if (credit && credit.line === line) return lot;
  }
  return null;
}

export type Contribution = {
  org: string;
  line: string;
  url?: string;
  lot: Lot | null;
};

/** A person's own entries, each joined to its published project when one exists. */
export function contributionsOf(person: Specialist): Contribution[] {
  return person.record.map((entry) => ({
    org: entry.org,
    line: entry.line,
    url: entry.url,
    lot: caseForEntry(person, entry.line),
  }));
}

/** Reviews that carry a name: a person or a client company, never a bare role. */
export function namedReviews(person: Specialist) {
  return (person.reviews ?? []).filter((review) => {
    const name = review.name.trim().toLowerCase();
    return name.length > 0 && name !== "client";
  });
}

/**
 * How large a portrait may be shown, in CSS pixels, decided by the file
 * behind it. A small original stays small on the page.
 */
export function portraitLimit(person: Specialist): number {
  if (!person.photo) return 0;
  if (person.id === "aneeb" || person.id === "hamza") return 280;
  return 420;
}

export function hostOf(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** A link shown as its address, without the scheme: host and path. */
export function addressOf(url: string) {
  try {
    const u = new URL(url);
    return (u.host.replace(/^www\./, "") + u.pathname).replace(/\/$/, "");
  } catch {
    return url;
  }
}
