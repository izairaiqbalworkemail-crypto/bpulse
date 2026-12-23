"use client";

import { useId, useMemo, useState, type ReactNode } from "react";

export type DirectoryItem = {
  id: string;
  text: string;
  groups: string[];
  card: ReactNode;
  preview: ReactNode;
};

type DirectoryGroup = { id: string; label: string; count: number };

/** The server supplies rendered rows and previews. Only selection and search run here. */
export function Directory({
  items,
  groups,
  direct,
}: {
  items: DirectoryItem[];
  groups: DirectoryGroup[];
  direct: boolean;
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [selected, setSelected] = useState("");
  const searchId = useId();
  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter(
      (item) =>
        (!group || item.groups.includes(group)) &&
        words.every((word) => item.text.includes(word))
    );
  }, [items, query, group]);
  const active = shown.find((item) => item.id === selected) ?? shown[0];
  const filtered = Boolean(query.trim() || group);

  return (
    <div className="bpp-dir">
      <div className="bpp-tools">
        <label className="bpp-search" htmlFor={searchId}>
          <span className="bp-sr">
            Search by name, role, technology or project
          </span>
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.2 13.2 17 17" />
          </svg>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, skill, technology or project"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <label className="bpp-filter">
          <span className="bp-sr">Filter by capability</span>
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">All capabilities</option>
            {groups.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label} ({item.count})
              </option>
            ))}
          </select>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m5 8 5 5 5-5" />
          </svg>
        </label>
        <div className="bpp-summary">
          <p role="status" aria-live="polite">
            {shown.length} {filtered && <>of {items.length} </>}profiles
          </p>
          {filtered && (
            <button
              type="button"
              onClick={() => {
                setGroup("");
                setQuery("");
                document.getElementById(searchId)?.focus();
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {active ? (
        <div className="bpp-browse">
          <div className="bpp-current">
            <div key={active.id}>{active.preview}</div>
          </div>
          <ul
            className="bpp-rows"
            aria-label={direct ? "Start an enquiry" : "Profiles"}
          >
            {shown.map((item) => (
              <li
                key={item.id}
                className={item.id === active.id ? "is-selected" : undefined}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setSelected(item.id);
                }}
                onFocus={() => setSelected(item.id)}
              >
                {item.card}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="bpp-empty">
          <h2 className="bpp-h2">No matching profiles</h2>
          <p>Try a broader term such as React, AWS or search.</p>
        </div>
      )}
    </div>
  );
}
