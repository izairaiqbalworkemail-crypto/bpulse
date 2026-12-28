"use client";

import { useRef, useState } from "react";
import s from "./collection.module.css";

type Article = {
  id: string;
  title: string;
  category: string;
  body: string;
  updated: string;
};

export function HandbookSearch({ articles }: { articles: Article[] }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(articles[0]?.id);
  const reading = useRef<HTMLElement>(null);
  const filtered = articles.filter((a) =>
    [a.title, a.category, a.body]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );
  const article = filtered.find((a) => a.id === active) ?? filtered[0];
  const related = filtered
    .filter((a) => a.category === article?.category && a.id !== article?.id)
    .slice(0, 3);
  const sections =
    article?.body.split(/\r?\n(?=#{1,4} )/).map((part) => {
      const heading = part.match(/^#{1,4} (.+)\r?\n?/);
      return {
        heading: heading?.[1],
        body: part.slice(heading?.[0].length ?? 0),
      };
    }) ?? [];
  function select(id: string) {
    setActive(id);
    requestAnimationFrame(() => {
      reading.current?.focus({ preventScroll: true });
      reading.current?.scrollIntoView({ block: "start" });
    });
  }
  return (
    <div className={s.book}>
      <div className={s.index}>
        <input
          type="search"
          placeholder="Search the handbook"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search the handbook"
        />
        <nav aria-label="Handbook articles">
          {filtered.map((a) => (
            <button
              key={a.id}
              aria-current={a.id === article?.id}
              onClick={() => select(a.id)}
            >
              <small>{a.category}</small>
              {a.title}
            </button>
          ))}
        </nav>
      </div>
      <article tabIndex={-1} ref={reading} className={s.article}>
        {article ? (
          <>
            <small>
              {article.category} · Updated {article.updated}
            </small>
            <h2>{article.title}</h2>
            {sections.filter((x) => x.heading).length > 1 && (
              <nav aria-label="On this page">
                <strong>On this page</strong>
                {sections.map(
                  (x, i) =>
                    x.heading && (
                      <a key={i} href={"#section-" + article.id + "-" + i}>
                        {x.heading}
                      </a>
                    )
                )}
              </nav>
            )}
            {sections.map((x, i) => (
              <div key={i}>
                {x.heading && (
                  <h3 id={"section-" + article.id + "-" + i}>{x.heading}</h3>
                )}
                <p>{x.body}</p>
              </div>
            ))}
            {!!related.length && (
              <footer>
                <h3>Related articles</h3>
                {related.map((a) => (
                  <button key={a.id} onClick={() => select(a.id)}>
                    {a.title}
                  </button>
                ))}
              </footer>
            )}
          </>
        ) : (
          <p role="status">
            No matching articles.{" "}
            <button onClick={() => setQuery("")}>Clear search</button>
          </p>
        )}
      </article>
    </div>
  );
}
