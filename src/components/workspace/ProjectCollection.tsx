"use client";

import { useState, type ReactNode } from "react";
import s from "./collection.module.css";

type Entry = {
  id: string;
  name: string;
  category: string;
  keywords?: string;
  content: ReactNode;
};

export function ProjectCollection({
  entries,
  kind,
}: {
  entries: Entry[];
  kind: "files" | "updates" | "decisions";
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("recent");
  const [grid, setGrid] = useState(false);
  const categories = Array.from(
    new Set(entries.map((e) => e.category).filter(Boolean))
  );
  const results = entries.filter(
    (e) =>
      (!category || e.category === category) &&
      [e.name, e.keywords, e.category]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  );
  if (sort === "name")
    results.sort((a, b) =>
      a.name.localeCompare(b.name, "en", { numeric: true })
    );
  if (sort === "oldest") results.reverse();
  const group =
    kind === "files" ? "categories" : kind === "updates" ? "authors" : "owners";
  return (
    <div className={s.collection}>
      <div className={s.tools}>
        <input
          type="search"
          placeholder={"Search " + kind}
          aria-label={"Search " + kind}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {categories.length > 1 && (
          <select
            aria-label={"Filter by " + group}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All {group}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label={"Sort " + kind}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="recent">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">A to Z</option>
        </select>
        {kind === "files" && (
          <div className={s.views}>
            <button
              type="button"
              onClick={() => setGrid(false)}
              aria-pressed={!grid}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setGrid(true)}
              aria-pressed={grid}
            >
              Grid
            </button>
          </div>
        )}
      </div>
      <p role="status" className={s.count}>
        {results.length} of {entries.length} {kind}
        {kind === "files" && " · Private to this project"}
      </p>
      {results.length ? (
        <div
          className={s.results}
          data-kind={kind}
          data-view={grid ? "grid" : "list"}
        >
          {results.map((e) => (
            <div key={e.id}>{e.content}</div>
          ))}
        </div>
      ) : (
        <div className={s.empty}>
          No matches.{" "}
          <button
            onClick={() => {
              setQuery("");
              setCategory("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

export function HandoverDownload({ summary }: { summary: string }) {
  return (
    <button
      type="button"
      className={s.download}
      onClick={() => {
        const href = URL.createObjectURL(
          new Blob([summary], { type: "text/plain;charset=utf-8" })
        );
        const a = document.createElement("a");
        a.href = href;
        a.download = "project-handover.txt";
        a.click();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
      }}
    >
      Download summary
    </button>
  );
}
