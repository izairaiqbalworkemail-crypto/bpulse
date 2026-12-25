/**
 * Client reviews.
 *
 * ONLY REAL, PERMITTED REVIEWS MAY BE ADDED HERE. Each entry must be the
 * client's own words, copied without edits, from a source that can be opened
 * (`sourceUrl`), and the client must have agreed to it being published.
 * Never write, paraphrase, shorten into a new meaning or "improve" a review,
 * and never add a placeholder or an example. Set `verified` to true only
 * after the owner has checked the source; unverified entries are not shown.
 *
 * While this list is empty, every Reviews block on the site renders nothing.
 */
export type Review = {
  /** The client's words, exactly as published at the source. */
  quote: string;
  name: string;
  role: string;
  company: string;
  /** Where the review can be read in its original place. */
  sourceUrl: string;
  /** A project id from projects.ts, when the review is about one project. */
  projectId?: string;
  /** A specialist id from specialists.ts, when the review names one person. */
  personId?: string;
  /** True only once the owner has checked the source and the permission. */
  verified: boolean;
};

export const reviews: Review[] = [];

const shown = () => reviews.filter((r) => r.verified);
export const reviewsForProject = (projectId: string) =>
  shown().filter((r) => r.projectId === projectId);
export const reviewsForProjects = (projectIds: string[]) =>
  shown().filter((r) => r.projectId !== undefined && projectIds.includes(r.projectId));
export const reviewsForPerson = (personId: string) =>
  shown().filter((r) => r.personId === personId);
