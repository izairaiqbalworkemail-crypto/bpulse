"use client";

import { useId, useMemo, useState, type ReactNode } from "react";

export type DirectoryItem = {
  id: string;
  /** Lower-case text the search reads: name, role, technology, project. */
  text: string;
  groups: string[];
  lead: boolean;
  card: ReactNode;
};

export type DirectoryGroup = { id: string; label: string; count: number };

/**
 * Search and expertise filters over the people cards. The cards themselves
 * are rendered on the server; this only decides which are shown.
 */
export function Directory({
  items,
  groups,
}: {
  items: DirectoryItem[];
  groups: DirectoryGroup[];
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const searchId = useId();

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter(
      (item) =>
        (group === null || item.groups.includes(group)) &&
        words.every((word) => item.text.includes(word)),
    );
  }, [items, query, group]);

  const filtered = query.trim().length > 0 || group !== null;
  const reset = () => {
    setQuery("");
    setGroup(null);
  };

  return (
    <div className="bpp-dir">
      <div className="bpp-tools">
        <div className="bpp-search">
          <label htmlFor={searchId} className="bp-sr">
            Search people by name, role, technology or project
          </label>
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.2 13.2 17 17" />
          </svg>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, role, technology or project"
            autoComplete="off"
            spellCheck={false}
          />
          {query ? (
            <button type="button" className="bpp-search-clear" onClick={() => setQuery("")}>
              Clear
            </button>
          ) : null}
        </div>

        <p className="bpp-count" role="status" aria-live="polite">
          {filtered ? (
            <>
              <strong>{shown.length}</strong> of {items.length} people
            </>
          ) : (
            <>
              <strong>{items.length}</strong> people
            </>
          )}
        </p>

        <div className="bpp-filters" role="group" aria-label="Filter by expertise">
          <button
            type="button"
            className="bpp-filter"
            aria-pressed={group === null}
            onClick={() => setGroup(null)}
          >
            All
          </button>
          {groups.map((item) => (
            <button
              key={item.id}
              type="button"
              className="bpp-filter"
              aria-pressed={group === item.id}
              onClick={() => setGroup(group === item.id ? null : item.id)}
            >
              {item.label}
              <span className="bpp-filter-n" aria-hidden="true">
                {item.count}
              </span>
              <span className="bp-sr">, {item.count} people</span>
            </button>
          ))}
        </div>
      </div>

      {shown.length > 0 ? (
        <ul className="bpp-grid">
          {shown.map((item) => (
            <li key={item.id} className={item.lead ? "bpp-cell is-lead" : "bpp-cell"}>
              {item.card}
            </li>
          ))}
        </ul>
      ) : (
        <div className="bpp-empty">
          <p className="bpp-empty-title">Nobody matches that yet.</p>
          <p>
            Try a technology such as React or AWS, a project name, or a role. The directory only
            lists what each person has published.
          </p>
          <button type="button" className="bp-btn bp-btn-quiet" onClick={reset}>
            Show everyone
          </button>
        </div>
      )}
    </div>
  );
}
