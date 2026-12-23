import { getCapability } from "@/content/capabilities";
import {
  projectStatusLabel,
  type ProjectEntry,
  type ProjectStatus,
} from "@/content/projects";
import { getSpecialist } from "@/content/specialists";
import {
  facetGroups,
  searchKey,
  type CatalogGroup,
  type FacetId,
  type Facets,
} from "./facets";

export const studyType = {
  practice: "Engineering study",
  experience: "Individual experience",
  studio: "Studio product",
};

function optionLabel(key: FacetId, value: string) {
  if (key === "person") return getSpecialist(value).name;
  if (key === "capability") return getCapability(value).need;
  if (key === "status") return projectStatusLabel[value as ProjectStatus];
  return value;
}

/** Only send display fields and a compact search index across the client boundary. */
function catalogItem(project: ProjectEntry) {
  const {
    id,
    name,
    art,
    scope,
    industry,
    featured,
    technologies,
    contributions,
  } = project;
  const facets: Facets = {
    industry: [industry],
    capability: project.capabilities,
    technology: technologies,
    platform: project.platforms,
    status: [project.status],
    person: contributions.map(({ personId }) => personId),
  };
  const text = searchKey(
    [
      name,
      scope,
      project.challenge,
      project.outcome,
      ...project.work,
      ...project.flow,
      studyType[project.kind],
      ...contributions.map(({ line }) => line),
      ...facetGroups.flatMap(({ id }) =>
        facets[id].map((value) => optionLabel(id, value))
      ),
    ].join(" ")
  );
  return {
    id,
    name,
    art,
    scope,
    industry,
    featured,
    technologies,
    text,
    facets,
    type: studyType[project.kind],
  };
}
export type CatalogItem = ReturnType<typeof catalogItem>;

export function catalogFor(projects: ProjectEntry[]) {
  const items = projects.map(catalogItem);
  const groups: CatalogGroup[] = facetGroups.map(({ id, label }) => {
    const values = new Set(items.flatMap((item) => item.facets[id]));
    const options = [...values]
      .map((value) => ({ value, label: optionLabel(id, value) }))
      .sort((a, b) => a.label.localeCompare(b.label));
    return { id, label, options };
  });
  return { items, groups };
}
