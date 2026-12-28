"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "./Icon";
import s from "./Mailbox.module.css";

export type InboxItem = {
  id: string;
  title: string;
  reference: string;
  context: string;
  preview: string;
  date: string;
  unread: number;
  status: string;
  search?: string;
};

export function RequestsList({
  items,
  staff = false,
  current,
  empty = "No requests in this view.",
}: {
  items: InboxItem[];
  staff?: boolean;
  current?: string;
  empty?: string;
}) {
  const [query, setQuery] = useState("");
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [order, setOrder] = useState("recent");
  const search = query.trim().toLowerCase();
  const matched = items.filter(
    (row) =>
      (!onlyUnread || row.unread > 0) &&
      [
        row.title,
        row.reference,
        row.context,
        row.preview,
        row.status,
        row.search,
      ].some((field) => field?.toLowerCase().includes(search))
  );
  if (order === "unread") matched.sort((a, b) => b.unread - a.unread);
  if (order === "title") matched.sort((a, b) => a.title.localeCompare(b.title));
  const root = staff ? "/admin/conversations/" : "/workspace/requests/";
  const heading = staff ? "Conversations" : "Requests";
  return (
    <section className={s.inbox} data-compact={!!current} aria-label={heading}>
      {current && <h2>{heading}</h2>}
      {items.length > 0 && (
        <div className={s.tools}>
          <label className={s.search}>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <circle cx="10" cy="10" r="6.75" />
              <path d="m15 15 6 6" />
            </svg>
            <input
              type="search"
              value={query}
              aria-label="Search conversations"
              placeholder={current ? "Search" : "Search conversations"}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {!current && !staff && items.length > 1 && (
            <select
              aria-label="Sort requests"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            >
              <option value="recent">Most recent</option>
              <option value="unread">Most unread</option>
              <option value="title">Title A–Z</option>
            </select>
          )}
          <button
            type="button"
            aria-pressed={onlyUnread}
            onClick={() => setOnlyUnread(!onlyUnread)}
          >
            Unread
          </button>
        </div>
      )}
      {matched.length === 0 ? (
        <div className={s.noResults} role="status">
          {!items.length ? (
            empty
          ) : (
            <>
              No matches.{" "}
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setOnlyUnread(false);
                }}
              >
                Clear filters
              </button>
            </>
          )}
        </div>
      ) : (
        <ul>
          {matched.map((item) => (
            <li key={item.id}>
              <Link
                prefetch={false}
                href={root + item.id}
                aria-current={current === item.id ? "page" : undefined}
                className={s.row}
                data-new={item.unread > 0}
              >
                <span className={s.symbol} aria-hidden="true">
                  {staff ? (
                    item.title.slice(0, 1).toUpperCase()
                  ) : (
                    <Icon name="message" />
                  )}
                </span>
                <span className={s.summary}>
                  <span className={s.title}>
                    {item.title}
                    {item.unread > 0 && (
                      <span className={s.count}>{item.unread} unread</span>
                    )}
                  </span>
                  <span className={s.snippet}>{item.preview}</span>
                  <span className={s.ref}>
                    {item.reference} · {item.context}
                  </span>
                </span>
                <span className={s.side}>
                  <span>{item.date}</span>
                  <strong>{item.status}</strong>
                </span>
                {!current && <Icon name="chevron" />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
