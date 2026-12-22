import type { Lot, Specialist } from "./types";
import { getLot, lots } from "./lots";
import { getSpecialist, specialists } from "./specialists";

/**
 * Credits. Who worked on what, derived from the published team roster.
 *
 * Nothing here is written by hand: a person is credited on a product only when
 * their own published profile names that client, and the line shown is the
 * line from their profile.
 */

/** Profile entries name the client loosely; this is the key each one contains. */
const orgKey: Record<string, string> = {
  sully: "sully",
  deepidv: "deepidv",
  myusta: "myusta",
  wearmeout: "wearmeout",
  "mythos-archive": "mythos",
  sba504: "sba 504",
  clearance: "clearance",
  evidero: "evidero",
  fullscript: "fullscript",
};

export type Credit = {
  person: Specialist;
  /** What this person did on this product, from their own profile. */
  line: string;
};

export function creditsFor(lot: Lot): Credit[] {
  const key = orgKey[lot.slug];
  if (!key) return [];
  const out: Credit[] = [];
  for (const person of specialists) {
    const entry = person.record.find((r) => r.org.toLowerCase().includes(key));
    if (entry) out.push({ person, line: entry.line });
  }
  // The named owner of the engagement leads the list.
  out.sort(
    (a, b) =>
      Number(b.person.id === lot.specialistId) -
      Number(a.person.id === lot.specialistId),
  );
  return out;
}

/** One person, one product, and the line that connects them. */
export type Signature = {
  person: Specialist;
  lot: Lot;
  line: string;
  /** First name in the possessive, for the headline. */
  possessive: string;
};

function signature(personId: string, lotSlug: string): Signature {
  const person = getSpecialist(personId);
  const lot = getLot(lotSlug);
  const credit = creditsFor(lot).find((c) => c.person.id === personId);
  if (!credit) {
    throw new Error(`${personId} is not credited on ${lotSlug}`);
  }
  const first = person.name.split(" ")[0];
  return { person, lot, line: credit.line, possessive: `${first}\u2019s` };
}

/** The four signatures the homepage opens with. */
export const heroSignatures: Signature[] = [
  signature("aneeb", "sully"),
  signature("fizza", "mythos-archive"),
  signature("najiullah", "deepidv"),
  signature("mehak", "fullscript"),
];

/** The cases the homepage shows in full. */
export const selectedWork: Lot[] = ["sully", "deepidv", "myusta", "mythos-archive"].map(
  getLot,
);

export const engagementCount = lots.length;
