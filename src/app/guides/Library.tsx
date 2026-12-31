"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Trail } from "@/components/Trail";
import type { Topic } from "@/content/guide-notes";
import { Bookmark, Icon, useList } from "./Controls";
import { Cover, type Edition } from "./Cover";
import s from "./guides.module.css";

export type Entry = Edition & {
  slug: string;
  title: string;
  author: string;
  minutes: number;
  topic: Topic;
  prompt: string;
  terms: string;
};
const tools = [
  ["custom-software-development-cost", "Compare quotes"],
  ["hire-developers-in-pakistan", "Check time zones"],
  ["llm-evaluation", "Score an AI test"],
];

function Books({ entries }: { entries: Entry[] }) {
  return (
    <nav className={s.books} aria-label="Featured guides">
      {[entries[1], entries[2], entries[0]].map((entry) => (
        <Link key={entry.slug} href={"/guides/" + entry.slug}>
          <Cover {...entry} />
          <span className={s.sr}>{entry.cover.join(" ")}</span>
        </Link>
      ))}
    </nav>
  );
}

export function Library({
  entries,
  intro,
  title,
}: {
  entries: Entry[];
  intro: string;
  title: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All guides");
  const saved = useList("saved");
  const search = useRef<HTMLInputElement>(null);
  const normalized = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const topics = [
    "All guides",
    ...new Set(entries.map((e) => e.topic)),
    "Saved",
  ];
  const result = entries.filter((e) => {
    const match =
      filter === "All guides" ||
      (filter === "Saved" ? saved.items.includes(e.slug) : filter === e.topic);
    const haystack = [e.title, e.author, e.topic, e.prompt, e.terms]
      .join(" ")
      .toLowerCase();
    const words = haystack.split(/[^a-z0-9]+/);
    return (
      match && normalized.every((t) => words.some((word) => word.startsWith(t)))
    );
  });
  const count = entries.filter((entry) =>
    saved.items.includes(entry.slug)
  ).length;
  const empty = filter === "Saved" && !count;
  return (
    <>
      <header className={s.wrap}>
        <Trail path="/guides" items={[{ name: "Guides" }]} />
        <div className={s.hero}>
          <div className={s.headline}>
            <h1>
              {title.split(" ")[0]}{" "}
              <span>
                {title.split(" ").slice(1).join(" ")}.
                <svg
                  viewBox="0 0 260 14"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 11Q119 -4 257 9"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              </span>
            </h1>
            <p>{intro}</p>
          </div>
          <Books entries={entries} />
          <form
            role="search"
            className={s.search}
            onSubmit={(e) => {
              e.preventDefault();
              document.getElementById("library")?.focus();
            }}
          >
            <Icon name="search" />
            <input
              ref={search}
              aria-label="Search guides"
              type="search"
              autoComplete="off"
              value={query}
              placeholder="Search guides or authors"
              onChange={(e) => setQuery(e.target.value)}
              aria-controls="results"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  search.current?.focus();
                }}
              >
                <Icon name="clear" />
              </button>
            ) : (
              <button type="submit" aria-label="Go to results">
                <Icon name="down" />
              </button>
            )}
          </form>
        </div>
      </header>
      <section
        id="library"
        tabIndex={-1}
        aria-label="Guide library"
        className={s.library}
      >
        <div className={s.wrap}>
          <div className={s.topics} role="group" aria-label="Filter guides">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                aria-pressed={topic === filter}
                onClick={() => setFilter(topic)}
                aria-controls="results"
              >
                {topic === "Saved" && <Icon name="bookmark" />}
                {topic}
                {(topic === "Saved" || topic === "All guides") && (
                  <span>{topic === "Saved" ? count : entries.length}</span>
                )}
              </button>
            ))}
          </div>
          <p role="status" className={s.sr}>
            {result.length} {result.length === 1 ? "guide" : "guides"} found
          </p>
          {filter === "Saved" && count > 0 ? (
            <p className={s.hint}>
              {saved.temporary
                ? "Browser storage is unavailable. Saved guides last until you reload."
                : "Saved in this browser. Select the bookmark again to remove a guide."}
            </p>
          ) : null}
          <ul className={s.entries} id="results">
            {result.map((e) => (
              <li key={e.slug}>
                <Link className={s.entry} href={"/guides/" + e.slug}>
                  <Cover {...e} />
                  <div className={s.summary}>
                    <div className={s.micro}>
                      <strong>{e.topic}</strong>
                      <span>{e.minutes} min read</span>
                    </div>
                    <h2>{e.title}</h2>
                    <p>{e.prompt}</p>
                    <span>
                      {e.author}
                      <Icon name="arrow" />
                    </span>
                  </div>
                </Link>
                <Bookmark slug={e.slug} name={e.title} />
              </li>
            ))}
          </ul>
          {!result.length && (
            <div className={s.empty}>
              <h2>{empty ? "No saved guides yet" : "No matching guides"}</h2>
              <p>
                {empty
                  ? "Use the bookmark on a guide to keep it in this browser."
                  : "Try a shorter phrase like “cost” or “launch”, or clear your filters."}
              </p>
              <button
                className={s.primary}
                type="button"
                onClick={() => {
                  setQuery("");
                  setFilter("All guides");
                }}
              >
                Show all guides
              </button>
            </div>
          )}
        </div>
      </section>
      <section className={s.wrap} aria-labelledby="tools-title">
        <div className={s.toolRow}>
          <h2 id="tools-title">Quick tools</h2>
          {tools.map(([slug, label]) => (
            <Link key={slug} href={"/guides/" + slug + "#example"}>
              {label}
              <Icon name="arrow" />
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
