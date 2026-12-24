"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ACTION, startHref, teamHref } from "./routes";
import s from "./people.module.css";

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

const ease = [0.2, 0.7, 0.1, 1] as const;

/* Filters live in the address so a filtered wall can be shared. */
const EVENT = "people2-filter";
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
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(EVENT));
}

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
  const reduce = useReducedMotion();
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const params = new URLSearchParams(search);
  const discipline =
    disciplines.find((d) => d.id === params.get("skill"))?.id ?? "";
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
    <div className={s.wall} data-ready={ready || undefined}>
      <div className={s.filters}>
        <div className={s.disciplines} role="group" aria-label="Filter by discipline">
          <button
            type="button"
            aria-pressed={!discipline}
            onClick={() => setFilters({ skill: "" })}
          >
            Everyone
          </button>
          {disciplines.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={d.id === discipline}
              onClick={() =>
                setFilters({ skill: d.id === discipline ? "" : d.id })
              }
            >
              {d.label}
            </button>
          ))}
        </div>
        <label className={s.tech}>
          <span className="bp-sr">Filter by technology</span>
          <select
            value={tech}
            onChange={(event) => setFilters({ tech: event.target.value })}
          >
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

      <p className={s.status} role="status">
        {project ? (
          <>
            Profiles linked to{" "}
            <Link href={"/work/" + project.id}>{project.label}</Link>.{" "}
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
        <ul className={s.grid}>
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((person) => {
              const match = project
                ? person.projects.find((p) => p.id === project.id)
                : undefined;
              const isOpen = open === person.id;
              return (
                <motion.li
                  key={person.id}
                  layout={reduce ? false : "position"}
                  initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.45, ease }}
                >
                  <article
                    className={s.tile}
                    data-open={isOpen || undefined}
                    data-person={person.id}
                  >
                    <Link href={teamHref(person.id)} className={s.tileLink}>
                      <span className={s.frame}>{person.portrait}</span>
                      <span className={s.tileText}>
                        {match ? (
                          <span className={s.match}>
                            {match.credit ? "Project credit" : "Related study"}
                          </span>
                        ) : null}
                        <span className={s.name}>{person.name}</span>
                        <span className={s.role}>{person.role}</span>
                      </span>
                    </Link>
                    <div className={s.veil} id={"strengths-" + person.id}>
                      <p>Strengths</p>
                      <ul>
                        {person.strengths.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                      <span aria-hidden="true">Open profile</span>
                    </div>
                    <button
                      type="button"
                      className={s.peek}
                      aria-expanded={isOpen}
                      aria-controls={"strengths-" + person.id}
                      aria-label={
                        (isOpen ? "Hide" : "Show") +
                        " strengths: " +
                        person.name
                      }
                      onClick={() => setOpen(isOpen ? null : person.id)}
                    >
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M10 4v12M4 10h12" />
                      </svg>
                    </button>
                  </article>
                </motion.li>
              );
            })}
          </AnimatePresence>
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
          <button type="button" className="bp-btn bp-btn-quiet" onClick={reset}>
            Show everyone
          </button>
        </div>
      )}
    </div>
  );
}
