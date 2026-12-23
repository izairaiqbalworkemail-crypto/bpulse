import type { Lot } from "./types";
import type { SignalId } from "./signals";
import { getProject, projects, projectStatusLabel } from "./projects";

/** Matching annotations on public studies. These are diagnostic examples, never credits. */
const annotations: Record<string, [string, SignalId[], Lot["grade"]["state"]]> =
  {
    "deepidv": [
      "031",
      ["third-party-sprawl", "api-contract-drift", "scope-unbounded"],
      "integration-blocked",
    ],
    "sully": [
      "034",
      ["no-release-owner", "single-point-knowledge"],
      "stalled",
    ],
    "myusta": [
      "028",
      ["no-deploy-path", "scope-unbounded"],
      "stalled",
    ],
    "wearmeout": [
      "036",
      ["staging-only", "no-deploy-path"],
      "incomplete",
    ],
    "knowledge-architecture": ["037", ["single-point-knowledge"], "incomplete"],
    "sba504": ["038", ["no-release-owner"], "incomplete"],
    "background-workers": ["039", ["no-deploy-path"], "incomplete"],
    "tenant-isolation": ["040", [], "incomplete"],
    "fullscript": [
      "041",
      ["third-party-sprawl", "api-contract-drift"],
      "incomplete",
    ],
  };
function asLot(id: string): Lot {
  const p = getProject(id);
  const [number, signals, state] = annotations[id] ?? ["", [], "incomplete"];
  return {
    slug: id,
    lotNumber: number ? `LOT ${number}` : "",
    signals,
    client: p.name,
    title: p.name,
    summary: p.scope,
    condition: p.challenge,
    highlights: p.work,
    outcome: p.outcome,
    grade: { state, grade: "sound", label: projectStatusLabel[p.status] },
    limits: [
      "The example describes engineering scope. It makes no claim about client results or release dates.",
    ],
    specialistId: p.contributions[0]?.personId ?? "",
    specialistCapability: p.capabilities[0],
    sources: [],
    attribution: { type: "public-case-study" },
    dataLines: [
      { label: "Status", value: projectStatusLabel[p.status] },
      { label: "Stack", value: p.technologies.join(", ") },
    ],
  };
}
export const lots = Object.keys(annotations).map(asLot);
const lotMap = new Map(projects.map((p) => [p.id, asLot(p.id)]));
export const findLot = (slug: string) => lotMap.get(slug);
export function getLot(slug: string): Lot {
  const lot = findLot(slug);
  if (!lot) throw new Error(`Unknown study: ${slug}`);
  return lot;
}
export function caseNumber(lot: { lotNumber: string } | string) {
  return (typeof lot === "string" ? lot : lot.lotNumber).replace(
    /^LOT\s+/i,
    ""
  );
}
