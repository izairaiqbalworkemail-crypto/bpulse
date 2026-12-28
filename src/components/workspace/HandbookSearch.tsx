"use client";

import { useMemo, useState } from "react";

import styles from "@/app/workspace/workspace.module.css";

type Article = { id: string; title: string; category: string; body: string };

/**
 * Client-side search across the articles the server already authorized. It
 * filters the list it was given; it never queries for content.
 */
export function HandbookSearch({ articles }: { articles: Article[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(articles[0]?.id ?? null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return articles;
    return articles.filter(
      (article) =>
        article.title.toLowerCase().includes(term) ||
        article.category.toLowerCase().includes(term) ||
        article.body.toLowerCase().includes(term),
    );
  }, [articles, query]);

  return (
    <div className={styles.handbook}>
      <input
        type="search"
        className={styles.handbookSearch}
        placeholder="Search the handbook"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label="Search the handbook"
      />
      {filtered.length ? (
        <div>
          {filtered.map((article) => (
            <div key={article.id} className={styles.handbookLine}>
              <button
                type="button"
                className={styles.handbookToggle}
                onClick={() => setOpen(open === article.id ? null : article.id)}
                aria-expanded={open === article.id}
              >
                <span className={styles.handbookTitle}>{article.title}</span>
                <span className={styles.handbookCategory}>{article.category}</span>
              </button>
              {open === article.id ? <p className={styles.handbookBody}>{article.body}</p> : null}
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.emptyBody}>No article matches “{query}”.</p>
      )}
    </div>
  );
}
