"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ExplorerItem } from "./data";
import { BrandMark } from "@/components/BrandMark";
import s from "./t5.module.css";

const FIRST = 6;
const plural = (n: number, one: string, many = one + "s") =>
  `${n} ${n === 1 ? one : many}`;

/** A count as a row of fixed bars: solid, outlined (studies), then empty. */
function Bars({
  solid,
  outline = 0,
  of,
  tone,
}: {
  solid: number;
  outline?: number;
  of: number;
  tone: "blue" | "ink";
}) {
  return (
    <span className={s.bars} data-tone={tone} aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        <i
          key={i}
          data-k={i < solid ? "solid" : i < solid + outline ? "outline" : undefined}
        />
      ))}
    </span>
  );
}

function Card({
  item,
  hidden,
  mostProjects,
  mostPeople,
  hrefs,
}: {
  item: ExplorerItem;
  hidden: boolean;
  mostProjects: number;
  mostPeople: number;
  hrefs: Record<string, string>;
}) {
  const records = item.studio + item.studies;
  return (
    <li className={s.card} data-extra={hidden || undefined}>
      <div className={s.cardTop}>
        <h3>
          <BrandMark name={item.name} size={28} />
          <Link href={item.href}>{item.name}</Link>
        </h3>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4.5 11.5l7-7m-5.5 0h5.5v5.5" />
        </svg>
      </div>
      <p className={s.role}>{item.role}</p>
      <dl className={s.evidence}>
        <div>
          <dt>{records > 0 ? plural(records, "project") : "No project record yet"}</dt>
          <dd>
            <Bars
              solid={item.studio}
              outline={item.studies}
              of={mostProjects}
              tone="blue"
            />
          </dd>
        </div>
        <div>
          <dt>{plural(item.people, "specialist")}</dt>
          <dd>
            <Bars solid={item.people} of={mostPeople} tone="ink" />
          </dd>
        </div>
      </dl>
      {item.usedWith.length > 0 && (
        <p className={s.with}>
          <span>With</span>
          {item.usedWith.map((name) =>
            hrefs[name] ? (
              <Link key={name} href={hrefs[name]}>
                <BrandMark name={name} size={18} />
                {name}
              </Link>
            ) : (
              <b key={name}>
                <BrandMark name={name} size={18} />
                {name}
              </b>
            ),
          )}
        </p>
      )}
    </li>
  );
}

export function Explorer({
  items,
  layers,
  mostProjects,
  mostPeople,
  initialLayer,
  initialQuery,
}: {
  items: ExplorerItem[];
  layers: string[];
  mostProjects: number;
  mostPeople: number;
  initialLayer: string;
  initialQuery: string;
}) {
  const [layer, setLayer] = useState(initialLayer);
  const [query, setQuery] = useState(initialQuery);
  const [all, setAll] = useState(false);
  const [rest, setRest] = useState(false);

  /* The layer and the search live in the address, so a view can be shared. */
  useEffect(() => {
    const url = new URL(window.location.href);
    if (layer === "All") url.searchParams.delete("layer");
    else url.searchParams.set("layer", layer);
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    if (url.href !== window.location.href)
      window.history.replaceState(null, "", url);
  }, [layer, query]);

  const q = query.trim().toLowerCase();
  const matches = (t: ExplorerItem) =>
    (layer === "All" || t.group === layer) &&
    (!q ||
      t.name.toLowerCase().includes(q) ||
      t.role.toLowerCase().includes(q) ||
      (t.published && t.usedWith.some((u) => u.toLowerCase().includes(q))));

  const pages = items.filter((t) => t.published);
  const hrefs = Object.fromEntries(pages.map((t) => [t.name, t.href]));
  const found = pages.filter(matches);
  const shown = new Set((all ? found : found.slice(0, FIRST)).map((t) => t.id));
  const others = items.filter((t) => !t.published && matches(t));
  const restOpen = rest || (found.length === 0 && others.length > 0);
  const countIn = (name: string) =>
    name === "All" ? pages.length : pages.filter((t) => t.group === name).length;
  const pick = (name: string) => {
    setLayer(name);
    setAll(false);
    setRest(false);
  };

  return (
    <div className={s.explorer}>
      <div className={s.controls}>
        <div className={s.tabs} role="group" aria-label="Layer">
          {["All", ...layers].map((name) => (
            <button
              key={name}
              type="button"
              data-t5-tab={name}
              aria-pressed={layer === name}
              onClick={() => pick(name)}
            >
              {name === "All" ? "All layers" : name}
              <i>{countIn(name)}</i>
            </button>
          ))}
        </div>
        <label className={s.search}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14" />
          </svg>
          <span className="bp-sr">Search the stack</span>
          <input
            type="search"
            name="q"
            data-t5-search=""
            placeholder="Search your stack"
            value={query}
            onChange={(event) => {
              /* A search looks through every layer. */
              setQuery(event.target.value);
              setLayer("All");
              setAll(false);
            }}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
      </div>

      <ul className={s.cards} data-count={Math.min(shown.size, 3)}>
        {pages.map((item) => (
          <Card
            key={item.id}
            item={item}
            hidden={!shown.has(item.id)}
            mostProjects={mostProjects}
            mostPeople={mostPeople}
            hrefs={hrefs}
          />
        ))}
      </ul>

      {found.length === 0 && others.length === 0 && (
        <p className={s.none}>
          <b>No record of “{query.trim()}”.</b> We will not claim one.{" "}
          <a href="#new">If your stack is not here</a>
        </p>
      )}

      <div className={s.after}>
        {found.length > FIRST && (
          <button
            type="button"
            className={s.toggle}
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? "Show fewer" : `Show all ${found.length}`}
          </button>
        )}
        {others.length > 0 && (
          <button
            type="button"
            className={s.toggle}
            data-quiet=""
            aria-expanded={restOpen}
            onClick={() => setRest(!restOpen)}
          >
            {restOpen
              ? "Hide the rest"
              : `Show all: ${others.length} more with less on record`}
          </button>
        )}
      </div>
      {others.length > 0 && (
        <ul className={s.chips} data-extra={!restOpen || undefined}>
          {others.map((t) => (
            <li key={t.id}>
              <BrandMark name={t.name} size={18} />
              {t.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
