"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { tieLabel, type Lens, type TeamMap as Data } from "./data";
import { BrandMark } from "@/components/BrandMark";
import { brandLogo } from "@/lib/brand-marks";
import { hrefWith, select, useSearch } from "./url";
import s from "./people.module.css";

type Nodes = Record<string, ReactNode>;

const LIMIT = 4;

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className={s.arrow}>
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

/**
 * One question, one row of answers, and the people for the chosen answer.
 * The choice lives in the address (?need, ?tech, ?skill, ?project, ?person),
 * so every earlier link into the team map still lands on the right people.
 */
export function Finder({
  data,
  faces,
  covers,
  initial,
  studyLine,
  variant,
  ask,
}: {
  data: Data;
  faces: Nodes;
  covers: Nodes;
  initial: string;
  studyLine: string;
  variant: "team" | "direct";
  /** The call tile that fills the row when fewer than four people answer. */
  ask: ReactNode;
}) {
  const { people, lenses } = data;
  const search = useSearch(initial);
  const [moved, setMoved] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const rail = useRef<HTMLDivElement>(null);

  const params = new URLSearchParams(search);
  const find = (mode: Lens["mode"], id: string | null) =>
    id ? lenses.find((l) => l.mode === mode && l.id === id) : undefined;
  const lens =
    find("project", params.get("project")) ??
    find("tech", params.get("tech")) ??
    find("skill", params.get("skill")) ??
    find("need", params.get("need")) ??
    lenses[0];
  const byId = new Map(people.map((p) => [p.id, p]));
  const names = new Map(data.projects.map((p) => [p.id, p.name]));
  const chosen = byId.get(params.get("person") ?? "");
  const group = lens.people.map((id) => byId.get(id)!);
  const pile = chosen ? [chosen, ...group.filter((p) => p !== chosen)] : group;
  const all = open === lens.key;
  const shown = all ? pile : pile.slice(0, LIMIT);

  const lensValues = (target: Lens) => ({
    need: target.mode === "need" ? target.id : "",
    tech: target.mode === "tech" ? target.id : "",
    skill: target.mode === "skill" ? target.id : "",
    project: target.mode === "project" ? target.id : "",
    person: "",
  });
  const go = (target: Lens) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    setMoved(true);
    select(lensValues(target));
  };

  /* On a phone the row swipes sideways: keep the chosen answer in view. */
  useEffect(() => {
    const row = rail.current;
    const active = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: active.offsetLeft - 20, behavior: "auto" });
  }, [lens.key]);

  const techs = lenses.filter((l) => l.mode === "tech" && l.listed);
  const offList = lens.mode === "project" || lens.mode === "skill" || (lens.mode === "tech" && !lens.listed);

  return (
    <div className={s.finder}>
      <div className={s.ask}>
        <h2 id="p5-ask" className={s.question}>
          What do you need?
        </h2>
        <form className={s.tech} method="get" action="">
          {lens.mode === "tech" && brandLogo(lens.label) ? (
            <BrandMark name={lens.label} size={28} />
          ) : null}
          <label htmlFor="p5-tech" className="bp-sr">
            Filter by technology
          </label>
          <select
            id="p5-tech"
            name="tech"
            value={lens.mode === "tech" && lens.listed ? lens.id : ""}
            onChange={(event) => {
              const next = techs.find((l) => l.id === event.target.value) ?? lenses[0];
              setMoved(true);
              select(lensValues(next));
            }}
          >
            <option value="">Filter by technology</option>
            {techs.map((item) => (
              <option key={item.key} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <noscript>
            <button type="submit">Show</button>
          </noscript>
        </form>
      </div>

      <div className={s.rail} ref={rail}>
        <nav className={s.choices} aria-labelledby="p5-ask">
          {offList ? (
            <a
              className={s.choice}
              aria-current="true"
              href={hrefWith(search, lensValues(lenses[0]))}
              onClick={go(lenses[0])}
            >
              {brandLogo(lens.label) ? <BrandMark name={lens.label} size={22} /> : null}
              {lens.label}
              <span className={s.clear} aria-hidden="true">
                ×
              </span>
              <span className="bp-sr"> (clear)</span>
            </a>
          ) : null}
          {lenses
            .filter((l) => l.mode === "need")
            .map((item) => (
              <a
                key={item.key}
                className={s.choice}
                href={hrefWith(search, lensValues(item))}
                aria-current={item.key === lens.key ? "true" : undefined}
                onClick={go(item)}
              >
                {item.label}
              </a>
            ))}
        </nav>
      </div>

      <p className={lens.mode === "need" ? "bp-sr" : s.line} role="status">
        {lens.mode === "need"
          ? `${pile.length} people: ${lens.label}`
          : lens.line}
      </p>

      <ul className={s.people} key={lens.key} data-moved={moved || undefined} data-count={Math.min(shown.length, LIMIT)}>
        {shown.map((person, i) => {
          const href = variant === "direct" ? "/direct/" + person.id : "/team/" + person.id;
          const work = person.work.slice(0, LIMIT);
          return (
            <li
              key={person.id}
              className={s.person}
              data-chosen={person === chosen || undefined}
              style={{ animationDelay: `${Math.min(i, 5) * 70}ms` }}
            >
              <Link href={href} className={s.portrait} data-person={person.id} tabIndex={-1} aria-hidden="true">
                {faces[person.id]}
              </Link>
              <div className={s.say}>
                <h3>{person.name}</h3>
                <p className={s.role}>{person.role}</p>
                <p className={s.strengths}>{person.strengths.join(" · ")}</p>
                <Link href={href} className={s.profile}>
                  {variant === "direct" ? `Write a brief for ${person.first}` : `See ${person.first}’s profile`}
                  <Arrow />
                </Link>
                {variant === "team" && work.length ? (
                  <details className={s.work} name="p5-work">
                    <summary>Show their work</summary>
                    <div className={s.drawer}>
                    <ul>
                      {work.map((item) => (
                        <li key={item.id}>
                          <Link href={"/work/" + item.id}>
                            <span className={s.cover}>{covers[item.id]}</span>
                            <b>{names.get(item.id)}</b>
                            <span className={s.tie} data-tie={item.tie}>
                              {tieLabel[item.tie]}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {work.some((item) => item.tie === "study") ? (
                      <p className={s.note}>{studyLine}</p>
                    ) : null}
                    </div>
                  </details>
                ) : null}
              </div>
            </li>
          );
        })}
        {shown.length < LIMIT ? (
          <li className={s.invite} style={{ animationDelay: `${shown.length * 70}ms` }}>
            {ask}
          </li>
        ) : null}
      </ul>

      {pile.length > LIMIT ? (
        <button
          type="button"
          className={s.all}
          aria-expanded={all}
          onClick={() => setOpen(all ? null : lens.key)}
        >
          {all ? "Show fewer" : `Show all ${pile.length}`}
        </button>
      ) : null}
    </div>
  );
}

/** The slim phone bar. It waits until the first screen has scrolled away. */
export function Bar({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const update = () => setShown(window.scrollY > window.innerHeight * 0.7);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <div className={s.bar} data-shown={shown || undefined}>
      {children}
    </div>
  );
}
