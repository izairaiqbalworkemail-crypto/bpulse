"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import s from "./guides.module.css";

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("bp-guides", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener("bp-guides", update);
  };
}
const local = new Map<string, string>();
function read(key: string) {
  if (local.has(key)) return local.get(key)!;
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}
export function useList(name: string) {
  const key = "bpulse.guides." + name;
  const value = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => ""
  );
  const items = value.split(",").filter(Boolean);
  function change(ids: string[]) {
    const next = ids.join(",");
    try {
      localStorage.setItem(key, next);
      local.delete(key);
    } catch {
      local.set(key, next);
    }
    window.dispatchEvent(new Event("bp-guides"));
  }
  return {
    items,
    temporary: local.has(key),
    reset: () => change([]),
    toggle: (id: string) =>
      change(
        items.includes(id) ? items.filter((x) => x !== id) : [...items, id]
      ),
  };
}

export function Icon({
  name,
}: {
  name:
    "bookmark" | "search" | "arrow" | "download" | "print" | "clear" | "down";
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d={
          {
            bookmark: "M5 4q0-1 1-1h12q1 0 1 1v17l-7-4.5L5 21Z",
            search:
              "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5",
            arrow: "M3 12h17m-7-7 7 7-7 7",
            down: "M12 3v17m-7-7 7 7 7-7",
            clear: "m6 6 12 12M6 18 18 6",
            download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
            print: "M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1",
          }[name]
        }
      />
    </svg>
  );
}

export function Bookmark({
  slug,
  name,
  label = false,
}: {
  slug: string;
  name: string;
  label?: boolean;
}) {
  const saved = useList("saved");
  const on = saved.items.includes(slug);
  const title = on ? "Remove from saved guides" : "Save guide";
  return (
    <button
      type="button"
      className={s.bookmark}
      title={title}
      onClick={() => saved.toggle(slug)}
      aria-label={(on ? "Saved " : "Save ") + name}
      aria-pressed={on}
    >
      <Icon name="bookmark" />
      {label && (on ? "Saved" : "Save")}
    </button>
  );
}

export function Checklist({
  slug,
  items,
  title,
}: {
  slug: string;
  items: string[];
  title: string;
}) {
  const list = useList("checks." + slug);
  const done = items.map((_, i) => list.items.includes(String(i)));
  const count = done.filter(Boolean).length;
  const worksheet = [
    "# " + title,
    "",
    "https://www.bpulse.dev/guides/" + slug,
    "",
    ...items.map(
      (item, i) => "- [" + (done[i] ? "x" : " ") + "] " + item + "\n  Notes: "
    ),
    "",
    "Next action: ",
    "Owner: ",
    "Review date: ",
    "",
  ].join("\n");
  return (
    <div className={s.checks}>
      <div className={s.counter}>
        <span aria-live="polite">
          {count} of {items.length} complete
        </span>
        <progress
          value={count}
          max={items.length}
          aria-label="Checklist progress"
        />
        <button type="button" onClick={list.reset} disabled={!count}>
          Reset
        </button>
      </div>
      {items.map((item, i) => (
        <label key={item}>
          <input
            type="checkbox"
            checked={done[i]}
            onChange={() => list.toggle(String(i))}
          />
          <span>{item}</span>
        </label>
      ))}
      <div className={s.actions}>
        <a
          className={s.primary}
          download={slug + "-checklist.md"}
          href={
            "data:text/markdown;charset=utf-8," + encodeURIComponent(worksheet)
          }
        >
          <Icon name="download" />
          Download checklist
        </a>
        <button
          type="button"
          className={s.ghost}
          onClick={() => window.print()}
        >
          <Icon name="print" />
          Print guide
        </button>
      </div>
      <small>
        {list.temporary
          ? "Storage is unavailable. Download to keep your progress."
          : "Progress stays in this browser."}{" "}
        The download is an editable Markdown file.
      </small>
    </div>
  );
}
export function Contents({ outline }: { outline: string[][] }) {
  const [current, setCurrent] = useState(outline[0][0]);
  useEffect(() => {
    const sections = outline.map(([id]) => document.getElementById(id));
    const update = () => {
      let active = outline[0][0];
      for (const section of sections) {
        if (section && section.getBoundingClientRect().top <= 120)
          active = section.id;
      }
      setCurrent(active);
    };
    update();
    document.addEventListener("scroll", update, { passive: true });
    return () => document.removeEventListener("scroll", update);
  }, [outline]);
  return (
    <ol>
      {outline.map(([id, label]) => (
        <li key={id}>
          <a
            href={"#" + id}
            aria-current={id === current ? "location" : undefined}
            onClick={(e) => {
              const details = e.currentTarget.closest("details");
              if (details) details.open = false;
            }}
          >
            {label}
          </a>
        </li>
      ))}
    </ol>
  );
}
