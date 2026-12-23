"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";

type DirectoryItem = {
  id: string;
  text: string;
  groups: string[];
  projects: { id: string; credit: boolean }[];
  card: ReactNode;
};
type Group = { id: string; label: string; count: number };

// Persist shareable facets in the URL. Free-text searches stay in memory.
const subscribe = (notify: () => void) => {
  window.addEventListener("popstate", notify);
  window.addEventListener("portfolio-filter", notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener("portfolio-filter", notify);
  };
};
function updateFilters(values: { project?: string; skill?: string }) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event("portfolio-filter"));
}

export function Directory({
  children,
  items,
  groups,
  projects,
}: {
  children: ReactNode;
  items: DirectoryItem[];
  groups: Group[];
  projects: { id: string; name: string }[];
}) {
  const [query, setQuery] = useState("");
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => ""
  );
  const params = new URLSearchParams(search);
  const group = groups.find((g) => g.id === params.get("skill"))?.id ?? "";
  const project =
    projects.find((p) => p.id === params.get("project"))?.id ?? "";
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = items.filter(
    (item) =>
      (!group || item.groups.includes(group)) &&
      (!project || item.projects.some((p) => p.id === project)) &&
      words.every((word) => item.text.includes(word))
  );
  const reset = () => {
    setQuery("");
    updateFilters({ skill: "", project: "" });
  };
  const filtered = !!(group || query || project);
  return (
    <div className="pf-directory">
      <div className="pf-tools">
        <div className="bpp-search">
          <svg viewBox="0 0 20 20" aria-hidden>
            <circle cx="9" cy="9" r="6" />
            <path d="M13 13l5 5" />
          </svg>
          <input
            type="search"
            aria-label="Search people by name, technology or project"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, skills or projects"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              className="bpp-search-clear"
              type="button"
              onClick={() => setQuery("")}
            >
              Clear
            </button>
          )}
        </div>
        <label className="pf-select">
          <span className="bp-sr">
            Filter portfolios by project or related study
          </span>
          <select
            value={project}
            onChange={(e) => updateFilters({ project: e.target.value })}
          >
            <option value="">All projects &amp; studies</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M3 6l5 5 5-5" />
          </svg>
        </label>
        <div role="status" className="pf-count">
          {filtered && (
            <button type="button" onClick={reset}>
              Reset
            </button>
          )}
          {shown.length} {shown.length === 1 ? "person" : "people"}
        </div>
      </div>
      <div
        className="bpp-filters"
        role="group"
        aria-label="Filter by expertise"
      >
        <button
          type="button"
          className="bpp-filter"
          onClick={() => updateFilters({ skill: "" })}
          aria-pressed={!group}
        >
          All
        </button>
        {groups.map((g) => (
          <button
            key={g.id}
            className="bpp-filter"
            type="button"
            aria-pressed={g.id === group}
            onClick={() => updateFilters({ skill: g.id === group ? "" : g.id })}
          >
            {g.label}
            <span className="bpp-filter-n">{g.count}</span>
          </button>
        ))}
      </div>
      {project && (
        <p className="pf-selection">
          Profiles featuring{" "}
          <Link href={"/work/" + project}>
            {projects.find((p) => p.id === project)?.name} ↗
          </Link>
        </p>
      )}
      {shown.length ? (
        <div className="pf-results">
          <ul className="pf-grid" role="list">
            {shown.map((item) => (
              <li key={item.id}>
                {project && (
                  <p className="pf-match">
                    {item.projects.find((p) => p.id === project)?.credit
                      ? "Project credit"
                      : "Related study"}
                  </p>
                )}
                {item.card}
              </li>
            ))}
          </ul>
          {children}
        </div>
      ) : (
        <div className="bpp-empty">
          <p className="bpp-empty-title">No matches for these filters.</p>
          <button type="button" className="bp-btn bp-btn-quiet" onClick={reset}>
            Show everyone
          </button>
        </div>
      )}
    </div>
  );
}
