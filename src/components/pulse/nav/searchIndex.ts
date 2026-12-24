import type { SearchEntry } from "@/content/knowledge";

let pending: Promise<SearchEntry[]> | null = null;

/**
 * Fetch the search index once per visit. A failed request is forgotten so
 * the next attempt can try again.
 */
export function loadSearchIndex(): Promise<SearchEntry[]> {
  pending ??= fetch("/search-index.json")
    .then((response) => {
      if (!response.ok) throw new Error(`Search index: ${response.status}`);
      return response.json() as Promise<SearchEntry[]>;
    })
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}
