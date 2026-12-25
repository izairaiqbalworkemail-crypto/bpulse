"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { ACTION, startHref, teamHref } from "./routes";
import s from "./team.module.css";

export type WallPerson = {
  id: string;
  name: string;
  role: string;
  strengths: string[];
  groups: string[];
  stack: string[];
  projects: { id: string; credit: boolean }[];
  portrait: ReactNode;
};
type Option = { id: string; label: string };

/* Filters live in the address so a filtered wall can be shared. */
const EVENT = "people3-filter";
const subscribe = (notify: () => void) => {
  window.addEventListener("popstate", notify);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(EVENT, notify);
  };
};
function setFilters(values: Record<string, string>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  url.hash = "";
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(EVENT));
}
const useSearch = () =>
  useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );

/** Every person at the same size. One filter row, kept in the address. */
export function Wall({
  people,
  disciplines,
  technologies,
  projects,
}: {
  people: WallPerson[];
  disciplines: Option[];
  technologies: string[];
  projects: Option[];
}) {
  const search = useSearch();
  const [open, setOpen] = useState<string | null>(null);

  const params = new URLSearchParams(search);
  const discipline = disciplines.find((d) => d.id === params.get("skill"))?.id ?? "";
  const tech = technologies.find((t) => t === params.get("tech")) ?? "";
  const project = projects.find((p) => p.id === params.get("project"));
  const shown = people.filter(
    (person) =>
      (!discipline || person.groups.includes(discipline)) &&
      (!tech || person.stack.includes(tech)) &&
      (!project || person.projects.some((p) => p.id === project.id)),
  );
  const filtered = Boolean(discipline || tech || project);
  const reset = () => setFilters({ skill: "", tech: "", project: "" });

  return (
    <div className={s.wall}>
      <div className={s.filters}>
        <div className={s.chips} role="group" aria-label="Filter by discipline">
          <button type="button" aria-pressed={!discipline} onClick={() => setFilters({ skill: "" })}>
            Everyone <i>{people.length}</i>
          </button>
          {disciplines.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={d.id === discipline}
              onClick={() => setFilters({ skill: d.id === discipline ? "" : d.id })}
            >
              {d.label}
            </button>
          ))}
        </div>
        <label className={s.tech}>
          <span className="bp-sr">Filter by technology</span>
          <select value={tech} onChange={(event) => setFilters({ tech: event.target.value })}>
            <option value="">Any technology</option>
            {technologies.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 6l5 5 5-5" />
          </svg>
        </label>
      </div>

      <p className={s.status} role="status" data-on={filtered || undefined}>
        {project ? (
          <>
            Profiles linked to <Link href={"/work/" + project.id}>{project.label}</Link>.{" "}
          </>
        ) : null}
        {filtered ? (
          <>
            {shown.length} of {people.length} people.{" "}
            <button type="button" onClick={reset}>
              Clear filters
            </button>
          </>
        ) : (
          <span className="bp-sr">{people.length} people</span>
        )}
      </p>

      {shown.length ? (
        <ul className={s.grid} key={search}>
          {shown.map((person, n) => {
            const match = project ? person.projects.find((p) => p.id === project.id) : undefined;
            const isOpen = open === person.id;
            return (
              <li key={person.id} style={{ "--d": `${Math.min(n, 8) * 40}ms` } as React.CSSProperties}>
                <article className={s.tile} data-open={isOpen || undefined} data-person={person.id}>
                  <Link href={teamHref(person.id)} className={s.tileLink}>
                    <span className={s.frame}>{person.portrait}</span>
                    <span className={s.tileText}>
                      {match ? (
                        <span className={s.match} data-credit={match.credit || undefined}>
                          {match.credit ? "Project credit" : "Related study"}
                        </span>
                      ) : null}
                      <span className={s.name}>{person.name}</span>
                      <span className={s.role}>{person.role}</span>
                    </span>
                    <span className={s.veil} id={"strengths-" + person.id}>
                      <span className={s.veilLabel}>Strengths</span>
                      <span className={s.veilList}>
                        {person.strengths.map((item) => (
                          <span key={item}>{item}</span>
                        ))}
                      </span>
                      <span className={s.veilGo}>
                        Open profile
                        <svg viewBox="0 0 20 20" aria-hidden="true">
                          <path d="M4 10h12M11 5l5 5-5 5" />
                        </svg>
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    className={s.peek}
                    aria-expanded={isOpen}
                    aria-controls={"strengths-" + person.id}
                    aria-label={(isOpen ? "Hide" : "Show") + " strengths: " + person.name}
                    onClick={() => setOpen(isOpen ? null : person.id)}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M10 4v12M4 10h12" />
                    </svg>
                  </button>
                </article>
              </li>
            );
          })}
          <li className={s.invite}>
            <Link href={startHref()}>
              <span>Your project could use this team.</span>
              <b>
                {ACTION}
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M4 10h12M11 5l5 5-5 5" />
                </svg>
              </b>
            </Link>
          </li>
        </ul>
      ) : (
        <div className={s.empty}>
          <p>No published profile matches those filters.</p>
          <button type="button" onClick={reset}>
            Show everyone
          </button>
        </div>
      )}
    </div>
  );
}

/** A discipline as a tile: it sets the wall's filter and returns to it. */
export function SkillLink({
  skill,
  className,
  children,
}: {
  skill: string;
  className?: string;
  children: ReactNode;
}) {
  const go = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    setFilters({ skill, tech: "", project: "" });
    const wall = document.getElementById("people");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    wall?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    wall?.focus({ preventScroll: true });
  };
  return (
    <a href={`${teamHref()}?skill=${skill}#people`} className={className} onClick={go}>
      {children}
    </a>
  );
}
