"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { select } from "./url";
import s from "./team4.module.css";

type Face = { id: string; name: string; role: string };
type Nodes = Record<string, ReactNode>;

/** The first screen's wall of people. It leans gently toward the pointer. */
export function HeroWall({ columns, faces }: { columns: Face[][]; faces: Nodes }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  return (
    <div
      ref={ref}
      className={s.wall}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const el = ref.current;
        if (!el) return;
        const box = el.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width - 0.5) * 2;
        const y = ((event.clientY - box.top) / box.height - 0.5) * 2;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
          el.style.setProperty("--mx", x.toFixed(3));
          el.style.setProperty("--my", y.toFixed(3));
        });
      }}
      onPointerLeave={() => {
        cancelAnimationFrame(frame.current);
        ref.current?.style.setProperty("--mx", "0");
        ref.current?.style.setProperty("--my", "0");
      }}
    >
      <i className={s.fieldCoral} aria-hidden="true" />
      <i className={s.fieldMint} aria-hidden="true" />
      <div className={s.cols}>
        {columns.map((column, c) => (
          <div key={c} className={s.col} data-col={c}>
            <ul className={s.colIn}>
              {column.map((person, i) => (
                <li key={person.id} style={{ animationDelay: `${c * 90 + i * 70}ms` }}>
                  <a
                    href={`?person=${person.id}#map`}
                    className={s.heroTile}
                    data-person={person.id}
                    aria-label={`${person.name}, ${person.role}: show on the team map`}
                    onClick={(event) => {
                      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                      event.preventDefault();
                      select({ person: person.id });
                      document.getElementById("map")?.scrollIntoView({
                        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                          ? "auto"
                          : "smooth",
                      });
                    }}
                  >
                    {faces[person.id]}
                    <span className={s.heroName} aria-hidden="true">
                      {person.name}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Everyone at a glance. Strengths show on hover, focus or tap. */
export function Tiles({
  people,
  faces,
  children,
}: {
  people: (Face & { strengths: string[] })[];
  faces: Nodes;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className={s.tiles}>
      {people.map((person) => {
        const isOpen = open === person.id;
        return (
          <li key={person.id} className={s.tile} data-open={isOpen || undefined}>
            <Link href={"/team/" + person.id} className={s.tileLink}>
              <span className={s.tileFace} data-person={person.id}>
                {faces[person.id]}
                <span className={s.veil} id={"t4-strengths-" + person.id}>
                  {person.strengths.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </span>
              </span>
              <b>{person.name}</b>
              <span className={s.tileRole}>{person.role}</span>
            </Link>
            <button
              type="button"
              className={s.more}
              aria-expanded={isOpen}
              aria-controls={"t4-strengths-" + person.id}
              aria-label={`${isOpen ? "Hide" : "Show"} strengths: ${person.name}`}
              onClick={() => setOpen(isOpen ? null : person.id)}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M10 4v12M4 10h12" />
              </svg>
            </button>
          </li>
        );
      })}
      {children}
    </ul>
  );
}

/** Scope first, then the people chosen for it. Cycles through the five needs. */
export function Forming({
  needs,
  faces,
  names,
}: {
  needs: { id: string; label: string; practice: string[]; people: string[] }[];
  faces: Nodes;
  names: Record<string, string>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [play, setPlay] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(([entry]) => setPlay(entry.isIntersecting), {
      threshold: 0.4,
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!play || held) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % needs.length), 4800);
    return () => window.clearInterval(timer);
  }, [play, held, needs.length]);

  const need = needs[index];
  const slots = Math.max(...needs.map((n) => n.people.length));
  return (
    <div
      ref={ref}
      className={s.forming}
      data-play={play || undefined}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className={s.sheet} key={"sheet" + need.id}>
        <span className={s.sheetTag}>Scope</span>
        <b>{need.label}</b>
        <ul>
          {need.practice.map((item, i) => (
            <li key={item} style={{ animationDelay: `${200 + i * 140}ms` }}>
              <i aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
      <svg className={s.join} viewBox="0 0 120 24" aria-hidden="true" key={"join" + need.id}>
        <path d="M2 12h108M100 4l10 8-10 8" />
      </svg>
      <div className={s.crew}>
        <span className={s.sheetTag}>People</span>
        <ul key={"crew" + need.id}>
          {Array.from({ length: slots }, (_, i) => {
            const id = need.people[i];
            return (
              <li key={i} data-empty={!id || undefined} style={{ animationDelay: `${900 + i * 180}ms` }}>
                {id ? (
                  <Link href={"/team/" + id} data-person={id} aria-label={names[id]}>
                    {faces[id]}
                  </Link>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** The slim phone bar. It waits until the first screen's button has scrolled away. */
export function Bar({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const update = () => setShown(window.scrollY > window.innerHeight * 0.6);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <div className={s.bar} data-t4-bar="" data-shown={shown || undefined}>
      {children}
    </div>
  );
}
