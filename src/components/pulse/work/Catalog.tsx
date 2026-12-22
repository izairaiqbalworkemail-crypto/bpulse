"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { FacetId, Facets } from "./facets";

export type CatalogItem = {
  slug: string;
  facets: Facets;
  /** Lower-cased words a search can match. */
  text: string;
};

export type CatalogGroup = {
  id: FacetId;
  label: string;
  values: { value: string; count: number }[];
};

export type MoreItem = { id: string; text: string };

type Pick = { group: FacetId; value: string } | null;

const ease = [0.2, 0.7, 0.1, 1] as const;

/**
 * The exhibition and its filters. The covers and cards are drawn on the
 * server and handed in; this only decides which of them are on the wall.
 * With nothing chosen, the featured project leads and the rest follow.
 */
export function Catalog({
  items,
  groups,
  feature,
  cards,
  more,
  moreRows,
  moreHead,
}: {
  items: CatalogItem[];
  groups: CatalogGroup[];
  feature: ReactNode;
  cards: Record<string, ReactNode>;
  more: MoreItem[];
  moreRows: Record<string, ReactNode>;
  moreHead: ReactNode;
}) {
  const [group, setGroup] = useState<FacetId>(groups[0].id);
  const [pick, setPick] = useState<Pick>(null);
  const [query, setQuery] = useState("");
  const reduce = useReducedMotion();
  const searchId = useId();
  const panelId = useId();

  const needle = query.trim().toLowerCase();
  const filtered = pick !== null || needle.length > 0;

  const shown = useMemo(
    () =>
      items.filter((item) => {
        if (pick && !item.facets[pick.group].includes(pick.value)) return false;
        if (needle && !item.text.includes(needle)) return false;
        return true;
      }),
    [items, pick, needle],
  );

  const shownMore = useMemo(
    () => (needle ? more.filter((item) => item.text.includes(needle)) : more),
    [more, needle],
  );

  const active = groups.find((entry) => entry.id === group) ?? groups[0];
  const grid = filtered ? shown : shown.slice(1);

  function reset() {
    setPick(null);
    setQuery("");
  }

  // The same properties either way, so the server and the browser agree;
  // with reduced motion nothing travels and nothing takes time.
  const move = {
    initial: { opacity: 0, y: reduce ? 0 : 14 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 0 },
    transition: reduce ? { duration: 0 } : { duration: 0.42, ease },
  };

  const summary = filtered
    ? `${shown.length} of ${items.length} case ${items.length === 1 ? "study" : "studies"}`
    : `${items.length} case studies`;

  return (
    <>
      <section className="bpw-wall" aria-label="Case studies">
        <div className="bp-shell">
          <div className="bpw-filter">
            <div className="bpw-filter-row">
              <div className="bpw-scroll" role="group" aria-label="Browse by">
                <div className="bpw-seg">
                  {groups.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      className="bpw-seg-btn"
                      aria-pressed={entry.id === group}
                      aria-controls={panelId}
                      onClick={() => {
                        setGroup(entry.id);
                        if (pick && pick.group !== entry.id) setPick(null);
                      }}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="bpw-search">
                <label htmlFor={searchId} className="bp-sr">
                  Search projects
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
                  placeholder="Search client, product or stack"
                  autoComplete="off"
                  enterKeyHint="search"
                />
              </div>
            </div>

            <div className="bpw-filter-row">
              <div
                id={panelId}
                className="bpw-scroll"
                role="group"
                aria-label={`Filter by ${active.label.toLowerCase()}`}
              >
                <div className="bpw-pills">
                  <button
                    type="button"
                    className="bpw-pill"
                    aria-pressed={pick === null}
                    onClick={() => setPick(null)}
                  >
                    All
                  </button>
                  {active.values.map(({ value, count }) => {
                    const on = pick?.group === active.id && pick.value === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        className="bpw-pill"
                        aria-pressed={on}
                        onClick={() => setPick(on ? null : { group: active.id, value })}
                      >
                        {value}
                        <span className="bpw-pill-n" aria-hidden="true">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="bpw-count" role="status" aria-live="polite">
                {summary}
              </p>
            </div>
          </div>

          <AnimatePresence initial={false} mode="popLayout">
            {!filtered ? (
              <motion.div key="feature" className="bpw-feature-slot" {...move}>
                {feature}
              </motion.div>
            ) : null}
          </AnimatePresence>

          {filtered && shown.length === 0 ? (
            <div className="bpw-empty">
              <svg viewBox="0 0 96 72" aria-hidden="true" focusable="false">
                <rect x="6" y="10" width="52" height="40" rx="8" />
                <rect x="38" y="24" width="52" height="40" rx="8" />
              </svg>
              <p className="bpw-empty-title">No case study matches that.</p>
              <p className="bpw-empty-text">
                {shownMore.length > 0
                  ? "There are matches under More work below. Or clear the filters to see all nine."
                  : "Try a client name, a product type or a technology, or clear the filters."}
              </p>
              <button type="button" className="bp-btn bp-btn-quiet" onClick={reset}>
                Clear filters
              </button>
            </div>
          ) : (
            <ul className={filtered ? "bpw-grid" : "bpw-grid bpw-grid-all"}>
              <AnimatePresence initial={false} mode="popLayout">
                {grid.map((item) => (
                  <motion.li
                    key={item.slug}
                    layout={reduce ? false : "position"}
                    className="bpw-grid-item"
                    {...move}
                  >
                    {cards[item.slug]}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </section>

      <section className="bpw-more bp-sheet bp-sheet-white" aria-labelledby="bpw-more-title">
        <div className="bp-shell">
          {moreHead}
          {shownMore.length > 0 ? (
            <ul className="bpw-more-list">
              {shownMore.map((item) => (
                <li key={item.id}>{moreRows[item.id]}</li>
              ))}
            </ul>
          ) : (
            <p className="bpw-more-none">None of these match “{query.trim()}”.</p>
          )}
        </div>
      </section>
    </>
  );
}
