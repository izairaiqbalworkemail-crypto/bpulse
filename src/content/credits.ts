import type { Lot, Specialist } from "./types";
import { getLot } from "./lots";
import { findProject, projects } from "./projects";
import { getSpecialist } from "./specialists";

export type Credit = { person: Specialist; line: string };
export function creditsFor(lot: Lot): Credit[] {
  return (findProject(lot.slug)?.contributions ?? []).map((c) => ({
    person: getSpecialist(c.personId),
    line: c.line,
  }));
}
export const selectedWork = [
  "deepidv",
  "sully",
  "fullscript",
  "mythos-archive",
].map(getLot);
export const engagementCount = projects.length;
