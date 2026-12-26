"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  search,
  type SearchEntry,
  type SearchKind,
} from "@/content/knowledge";
import { BrandMark } from "@/components/BrandMark";
import { brand } from "@/config/brand";
import { ArrowIcon, CloseIcon, OpenIcon, SearchIcon } from "./icons";
import { loadSearchIndex } from "./searchIndex";
import { useDialog } from "./useDialog";

const kindLabel: Record<SearchKind, string> = {
  project: "Projects",
  person: "People",
  capability: "Services",
  industry: "Industries",
  technology: "Technologies",
  page: "Pages",
};

type Group = { kind: SearchKind; heading: string; entries: SearchEntry[] };

/** Ranked results, gathered by kind. The best-ranked kind leads. */
function groupByKind(entries: SearchEntry[]): Group[] {
  const groups: Group[] = [];
  for (const entry of entries) {
    let group = groups.find((g) => g.kind === entry.kind);
    if (!group) {
      group = { kind: entry.kind, heading: kindLabel[entry.kind], entries: [] };
      groups.push(group);
    }
    group.entries.push(entry);
  }
  return groups;
}

/** What to show before anything is typed: a way into each part of the site. */
function startingPoints(index: SearchEntry[]): Group[] {
  const take = (kind: SearchKind, count: number) =>
    index.filter((e) => e.kind === kind).slice(0, count);
  return [
    { kind: "project" as const, heading: "Recent work", entries: take("project", 4) },
    { kind: "capability" as const, heading: kindLabel.capability, entries: take("capability", 3) },
    { kind: "page" as const, heading: "Start here", entries: take("page", 3) },
  ].filter((g) => g.entries.length > 0);
}

export default function SearchDialog({
  onClose,
  startHref,
  contactHref,
}: {
  onClose: () => void;
  startHref: string;
  contactHref: string;
}) {
  const router = useRouter();
  const uid = useId();
  const listId = `${uid}-list`;
  const surface = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);

  useDialog(surface, true, onClose);

  useEffect(() => {
    let live = true;
    loadSearchIndex().then(
      (entries) => live && setIndex(entries),
      () => live && setFailed(true)
    );
    return () => {
      live = false;
    };
  }, []);

  const typed = query.trim();
  const groups = useMemo(() => {
    if (!index) return [];
    return typed ? groupByKind(search(index, typed, 18)) : startingPoints(index);
  }, [index, typed]);
  const flat = useMemo(() => groups.flatMap((g) => g.entries), [groups]);
  const terms = useMemo(() => {
    const titles = (kind: SearchKind, count: number) =>
      (index ?? [])
        .filter((e) => e.kind === kind)
        .slice(0, count)
        .map((e) => e.title);
    const found = [...titles("technology", 4), ...titles("industry", 2)];
    return found.length > 0 ? found : titles("capability", 5);
  }, [index]);

  const optionId = (entry: SearchEntry) =>
    `${uid}-${entry.kind}-${entry.id.replace(/[^a-z0-9-]/gi, "_")}`;
  const current = flat[Math.min(active, flat.length - 1)];
  const empty = Boolean(index) && typed !== "" && flat.length === 0;

  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [current]);

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (flat.length === 0) return;
    const move = (to: number) => {
      event.preventDefault();
      setActive((to + flat.length) % flat.length);
    };
    const at = Math.min(active, flat.length - 1);
    if (event.key === "ArrowDown") move(at + 1);
    else if (event.key === "ArrowUp") move(at - 1);
    else if (event.key === "Home" && event.metaKey) move(0);
    else if (event.key === "End" && event.metaKey) move(flat.length - 1);
    else if (event.key === "Enter" && current) {
      event.preventDefault();
      onClose();
      router.push(current.href);
    }
  }

  const status = !index
    ? failed
      ? "Search is unavailable."
      : "Loading search."
    : typed === ""
      ? ""
      : flat.length === 0
        ? `No results for ${typed}.`
        : `${flat.length} ${flat.length === 1 ? "result" : "results"}.`;

  return (
    <div className="bp-search" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={surface}
        role="dialog"
        aria-modal="true"
        aria-label="Search the site"
        tabIndex={-1}
        className="bp-search-surface"
      >
        <div className="bp-search-field">
          <SearchIcon className="bp-search-glass" />
          <input
            data-autofocus
            type="text"
            inputMode="search"
            enterKeyHint="search"
            role="combobox"
            aria-expanded={flat.length > 0}
            aria-controls={listId}
            aria-activedescendant={current ? optionId(current) : undefined}
            aria-autocomplete="list"
            aria-label="Search projects, people, expertise and technology"
            placeholder="Search projects, people, technology"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            className="bp-search-input"
          />
          <button type="button" onClick={onClose} className="bp-search-close">
            <span className="bp-search-esc" aria-hidden="true">Esc</span>
            <CloseIcon className="bp-search-x" />
            <span className="bp-vh">Close search</span>
          </button>
        </div>

        <p role="status" className="bp-vh">
          {status}
        </p>

        <div className="bp-search-body" ref={list}>
          {!index ? (
            <p className="bp-search-note">
              {failed ? (
                <>
                  Search could not load. Write to{" "}
                  <a href={`mailto:${brand.contact.email}`}>{brand.contact.email}</a> and we
                  will point you to it.
                </>
              ) : (
                "Loading the index…"
              )}
            </p>
          ) : null}

          {index && typed === "" && terms.length > 0 ? (
            <div className="bp-search-try">
              <span id={`${uid}-try`}>Try</span>
              <ul aria-labelledby={`${uid}-try`}>
                {terms.map((term) => (
                  <li key={term}>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        setActive(0);
                        surface.current?.querySelector("input")?.focus();
                      }}
                    >
                      <BrandMark name={term} size={18} />
                      {term}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div id={listId} role="listbox" aria-label="Results" className="bp-search-list">
            {groups.map((group) => {
              const headingId = `${uid}-h-${group.heading.replace(/\W/g, "")}`;
              return (
                <div key={group.heading} role="group" aria-labelledby={headingId} className="bp-search-group">
                  <p id={headingId} className="bp-search-kind">
                    {group.heading}
                  </p>
                  {group.entries.map((entry) => {
                    const on = entry === current;
                    return (
                      <Link
                        key={`${entry.kind}:${entry.id}`}
                        id={optionId(entry)}
                        role="option"
                        aria-selected={on}
                        tabIndex={-1}
                        href={entry.href}
                        onClick={onClose}
                        onPointerMove={() => on || setActive(flat.indexOf(entry))}
                        className="bp-search-row"
                      >
                        {entry.kind === "technology" ? (
                          <BrandMark name={entry.title} size={28} />
                        ) : null}
                        <span className="bp-search-text">
                          <span className="bp-search-title">{entry.title}</span>
                          <span className="bp-search-sub">{entry.sub}</span>
                        </span>
                        <span className="bp-search-go" aria-hidden="true">
                          <OpenIcon />
                        </span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {empty ? (
            <div className="bp-search-empty">
              <p className="bp-search-empty-title">
                Nothing here matches “{typed}”.
              </p>
              <p className="bp-search-empty-body">
                That does not mean we cannot build it. Tell us what you are working on and a
                person will answer.
              </p>
              <div className="bp-search-empty-actions">
                <Link href={startHref} onClick={onClose} className="bp-btn bp-btn-pulse">
                  Start a project
                  <ArrowIcon className="bp-search-arrow" />
                </Link>
                <Link href={contactHref} onClick={onClose} className="bp-btn bp-btn-quiet">
                  Contact the studio
                </Link>
              </div>
            </div>
          ) : null}
        </div>

      </div>
    </div>
  );
}
