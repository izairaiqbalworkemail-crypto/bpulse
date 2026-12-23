import { lots } from "@/content/lots";
import type { EntryState, IndexProject, Lot, RailStage } from "@/content/types";
import { closeStages } from "@/content/process";

import { projects } from "./projects";
const tagged = new Set(lots.map((l) => l.slug));
export const indexProjects: IndexProject[] = projects
  .filter((p) => !tagged.has(p.id))
  .map((p) => ({
    id: p.id,
    client: p.name,
    line: p.scope,
    stack: p.technologies.join(", "),
    url: `/work/${p.id}`,
    entryState:
      p.kind === "studio" ? "from blank canvas" : "taken over mid-flight",
  }));
export const lotEntryState: Record<string, EntryState> = {
  "myusta": "from blank canvas",
  "wearmeout": "taken over mid-flight",
  "deepidv": "entered unfinished",
  "sully": "taken over mid-flight",
  "tenant-isolation": "entered unfinished",
  "background-workers": "taken over mid-flight",
  "fullscript": "taken over mid-flight",
};
export const lotCloseStage: Record<string, (typeof closeStages)[number]["id"]> =
  {};

export const entryStates: EntryState[] = [
  "taken over mid-flight",
  "entered unfinished",
  "from blank canvas",
];

export type CatalogueRow =
  | {
      kind: "lot";
      id: string;
      client: string;
      line: string;
      entryState: EntryState;
      capability: string;
      href: string;
      lot: Lot;
    }
  | {
      kind: "index";
      id: string;
      client: string;
      line: string;
      entryState: EntryState;
      capability?: undefined;
      href?: string;
      project: IndexProject;
    };

export function getCatalogue(): CatalogueRow[] {
  const lotRows: CatalogueRow[] = lots.map((lot) => ({
    kind: "lot",
    id: lot.slug,
    client: lot.client,
    line: lot.summary,
    entryState: lotEntryState[lot.slug] ?? "from blank canvas",
    capability: lot.specialistCapability,
    href: `/work/${lot.slug}`,
    lot,
  }));
  const indexRows: CatalogueRow[] = indexProjects.map((project) => ({
    kind: "index",
    id: project.id,
    client: project.client,
    line: project.line,
    entryState: project.entryState,
    href: project.url,
    project,
  }));
  return [...lotRows, ...indexRows];
}

export function stagesForLot(slug: string): RailStage[] {
  const currentId = lotCloseStage[slug];
  const order = closeStages.map((stage) => stage.id);
  const currentIndex = currentId ? order.indexOf(currentId) : -1;
  return closeStages.map((stage, index) => {
    let status: RailStage["status"] = "upcoming";
    if (currentIndex >= 0) {
      if (index < currentIndex) status = "complete";
      else if (index === currentIndex) status = "current";
    }
    return { id: stage.id, label: stage.label, status };
  });
}
