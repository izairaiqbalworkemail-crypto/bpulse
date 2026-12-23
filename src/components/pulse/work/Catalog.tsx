"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { getProject } from "@/content/projects";
import { ProjectCover } from "../Poster";
import type { CatalogItem } from "./data";
import {
  matches,
  searchKey,
  selectedOptions,
  type CatalogGroup,
} from "./facets";

function watchQuery(refresh: () => void) {
  window.addEventListener("popstate", refresh);
  window.addEventListener("work-filter", refresh);
  return () => {
    window.removeEventListener("popstate", refresh);
    window.removeEventListener("work-filter", refresh);
  };
}

// The full collection is prerendered for crawlers and keyboard browsing.
// The URL acts as a single source of filter state, including on back/forward.
function updateQuery(change: (params: URLSearchParams) => void) {
  const url = new URL(window.location.href);
  change(url.searchParams);
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event("work-filter"));
}

function Feature({ item }: { item: CatalogItem }) {
  const project = getProject(item.id);
  const href = "/work/" + project.id;
  return (
    <article className="bpw-feature bpw-feature-slot">
      <Link
        href={href}
        className="bpw-feature-art"
        tabIndex={-1}
        aria-hidden="true"
      >
        <ProjectCover project={project} />
      </Link>
      <div className="bpw-feature-body">
        <div className="bp-chips">
          <span className="bp-chip bp-chip-mist">Featured project</span>
          <span className="bp-chip">{project.industry}</span>
        </div>
        <h2 className="bpw-feature-title">
          <Link href={href}>{project.name}</Link>
        </h2>
        <p className="bpw-feature-text">{project.scope}</p>
        <p className="bpw-feature-text">{project.challenge}</p>
        <div className="bp-chips">
          {project.technologies.map((t) => (
            <span className="bp-chip" key={t}>
              {t}
            </span>
          ))}
        </div>
        <Link href={href} className="bp-btn bp-btn-ink bpw-feature-go">
          View the project <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

function ProjectLink({ item }: { item: CatalogItem }) {
  return (
    <Link href={`/work/${item.id}`} className="bpw-entry">
      <span className="bpw-entry-art">
        <ProjectCover project={getProject(item.id)} />
      </span>
      <span className="bpw-entry-name">{item.name}</span>
      <span className="bpw-entry-kind">
        {item.industry}
        <span className="bpw-entry-type">{item.type}</span>
      </span>
      <span className="bpw-entry-scope">{item.scope}</span>
      <span className="bpw-entry-tech">
        {item.technologies.slice(0, 3).join(" · ")}
      </span>
      <span className="bpw-entry-go" aria-hidden="true">
        <span>Explore</span>
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M4 12H20M13 5L20 12L13 19" />
        </svg>
      </span>
    </Link>
  );
}

export function Catalog({
  items,
  groups,
}: {
  items: CatalogItem[];
  groups: CatalogGroup[];
}) {
  const query = useSyncExternalStore(
    watchQuery,
    () => window.location.search,
    () => ""
  );
  const params = new URLSearchParams(query);
  const search = params.get("q") ?? "";
  const words = searchKey(search).split(" ").filter(Boolean);
  const selected = selectedOptions(groups, params);
  const filtering = Boolean(selected.size || search);
  const shown = items.filter((item) => matches(item, words, selected));
  const features = filtering ? [] : shown.filter((item) => item.featured);
  const compact = filtering ? shown : shown.filter((item) => !item.featured);

  function setParam(key: string, value: string) {
    updateQuery((next) => (value ? next.set(key, value) : next.delete(key)));
  }

  function reset() {
    updateQuery((next) => {
      for (const group of groups) next.delete(group.id);
      next.delete("q");
    });
  }

  return (
    <>
      <header className="bpw-top">
        <h1 className="bp-page-title bpw-title">
          <span className="bp-page-title-in">
            Project <em>catalog</em>
          </span>
        </h1>
        <label className="bpw-search">
          <span className="bp-sr">Search projects</span>
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.2 13.2 17 17" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(event) => setParam("q", event.target.value)}
            placeholder="Search projects, tools or people"
            autoComplete="off"
            enterKeyHint="search"
          />
        </label>
      </header>
      <p className="bp-lede" style={{ marginBottom: 24, maxWidth: "70ch" }}>
        Explore projects by industry, technology or contributor. Each study
        focuses on a specific engineering decision.
      </p>
      <div className="bpw-filter" role="group" aria-label="Filter projects">
        {groups.map(({ id, label, options }) => {
          const available = shownForOtherFilters(id);
          return (
            <label
              key={id}
              className="bpw-filter-field"
              data-active={selected.has(id)}
            >
              <span className="bp-sr">{label}</span>
              <select
                name={id}
                value={selected.get(id) ?? ""}
                onChange={(event) => setParam(id, event.target.value)}
              >
                <option value="">{label}</option>
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label} ({available.get(option.value) ?? 0})
                  </option>
                ))}
              </select>
              <svg
                viewBox="0 0 16 16"
                width="16"
                height="16"
                aria-hidden="true"
              >
                <path
                  d="M3 6L8 11L13 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              </svg>
            </label>
          );
        })}
      </div>
      <div className="bpw-filter-info">
        <p role="status" className="bpw-count">
          {filtering ? `${shown.length} of ` : ""}
          {items.length} entries
        </p>
        {groups.map((group) => {
          const choice = group.options.find(
            (option) => option.value === selected.get(group.id)
          );
          return choice ? (
            <button
              key={group.id}
              type="button"
              className="bpw-remove"
              onClick={() => setParam(group.id, "")}
            >
              <span className="bp-sr">Remove {group.label} filter </span>
              {choice.label} <span aria-hidden="true">×</span>
            </button>
          ) : null;
        })}
        {filtering ? (
          <button type="button" className="bpw-clear" onClick={reset}>
            Clear filters
          </button>
        ) : null}
      </div>

      {features.length > 0 ? (
        <section aria-label="Featured projects">
          <Feature item={features[0]} />
          <ul className="bpw-showcase">
            {features.slice(1).map((item) => (
              <li key={item.id}>
                <ProjectLink item={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {compact.length > 0 ? (
        <section
          className="bpw-list"
          aria-label={filtering ? "Matching projects" : "Project index"}
        >
          {features.length ? (
            <h2 className="bp-display bpw-h2">More work</h2>
          ) : null}
          <ul>
            {compact.map((item) => (
              <li key={item.id}>
                <ProjectLink item={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!shown.length ? (
        <div className="bpw-empty">
          <h2 className="bpw-empty-title">No matching projects</h2>
          <p className="bpw-empty-text">
            Try a different technology or remove a filter.
          </p>
          <button type="button" className="bp-btn bp-btn-ink" onClick={reset}>
            Show all projects
          </button>
        </div>
      ) : null}
    </>
  );

  /** Count each option against the other active facets, so changing one remains possible. */
  function shownForOtherFilters(id: CatalogGroup["id"]) {
    const counts = new Map<string, number>();
    for (const item of items) {
      if (!matches(item, words, selected, id)) continue;
      for (const value of item.facets[id])
        counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return counts;
  }
}
