/**
 * Brief tokens and brief state. Pure, so it can be tested without a database.
 *
 * A brief link is a 32-byte random hex string. It is not a secret the site
 * generates on the fly: a staff member issues it, records it here, and the
 * route refuses anything that is not exactly 64 hex characters.
 */

export type BriefStatus = "draft" | "approved" | "revoked";

export type Brief = {
  /** 64 hex characters — 32 bytes of entropy. */
  token: string;
  /** Internal reference. Never shown to the client. */
  ref: string;
  /** Fixture briefs are labelled and must never be mistaken for a real client. */
  fixture: boolean;
  clientName: string;
  title: string;
  status: BriefStatus;
  confidential: boolean;
  issuedAt: string;
  /** ISO date. After this the link stops resolving. */
  expiresAt: string;
  /** The human who reviewed and approved the draft. Required to publish. */
  reviewer: string | null;
  missionSlugs: string[];
  summary: string;
  requirements: string[];
  approach: string[];
  engineerIds: string[];
  preliminaryScope: string[];
  estimate: string;
  estimateNote: string;
  nextAction: string;
};

export const TOKEN_PATTERN = /^[0-9a-f]{64}$/;

export function isValidToken(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}

export type BriefState = "open" | "draft" | "expired" | "revoked";

/**
 * A brief resolves only when it is approved, inside its window, and not
 * revoked. A draft is never shown to a client, even with the link.
 */
export function briefState(brief: Brief, now: Date): BriefState {
  if (brief.status === "revoked") return "revoked";
  if (brief.status === "draft") return "draft";
  if (!brief.reviewer) return "draft";
  if (now.getTime() >= new Date(brief.expiresAt).getTime()) return "expired";
  return "open";
}

/** True when the brief may be served without a studio session. */
export function isPublicBrief(brief: Brief): boolean {
  return !brief.confidential;
}

export function expiryLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}