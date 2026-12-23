export const facetGroups = [
  { id: "industry", label: "Industry" },
  { id: "capability", label: "Capability" },
  { id: "technology", label: "Technology" },
  { id: "platform", label: "Platform" },
  { id: "status", label: "Status" },
  { id: "person", label: "Contributor" },
] as const;

export type FacetId = (typeof facetGroups)[number]["id"];
export type Facets = Record<FacetId, string[]>;
export type CatalogGroup = {
  id: FacetId;
  label: string;
  options: { value: string; label: string }[];
};

export function searchKey(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/[-_./]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Keep shared links stable even when display labels change. */
export function selectedOptions(
  groups: CatalogGroup[],
  params: URLSearchParams
) {
  const selected = new Map<FacetId, string>();
  for (const group of groups) {
    const raw = params.get(group.id);
    if (!raw) continue;
    const match = group.options.find(
      ({ value, label }) => value === raw || searchKey(label) === searchKey(raw)
    );
    if (match) selected.set(group.id, match.value);
  }
  return selected;
}

export function matches(
  item: { facets: Facets; text: string },
  words: string[],
  selected: Map<FacetId, string>,
  skip?: FacetId
) {
  if (!words.every((word) => item.text.includes(word))) return false;
  for (const [key, value] of selected) {
    if (key !== skip && !item.facets[key].includes(value)) return false;
  }
  return true;
}
