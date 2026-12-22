"use client";

import "@/app/pulse-explorer.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { capabilities } from "@/content/capabilities";
import { ladder } from "@/content/ladder";
import { missionBySlug } from "@/content/missions";
import { getSpecialist } from "@/content/specialists";
import { getProject, projects, projectStatusLabel } from "@/content/projects";
import { Portrait } from "./Portrait";

/**
 * The expertise explorer.
 *
 * Three columns that are really one graph: what a client needs, the engineers
 * who do it, and every project where it has been done. Choose anything in any
 * column and the connections it has are drawn; everything unrelated steps
 * back. Below, the selection is spelled out: what it involves, what lands in
 * your hands, and the published offer it starts with.
 *
 * Every connection comes from published content: a need names its people and
 * its evidence (content/capabilities), and a person is joined to a project
 * only where the project's own record names them (content/projects).
 */

type Kind = "need" | "person" | "project";
type Pick = { kind: Kind; id: string };

const ease = [0.2, 0.7, 0.1, 1] as const;

const personIds = [...new Set(capabilities.flatMap((item) => item.people))];
/** The projects with a published case. The full register lives on /work. */
const projectIds = projects.filter((project) => project.lotSlug).map((project) => project.id);

/** person id → the projects their record names them on. */
const creditedOn: Record<string, string[]> = Object.fromEntries(
  personIds.map((id) => [id, projects.filter((p) => p.people.includes(id)).map((p) => p.id)]),
);

type Edge = { from: string; to: string };

function resolve(pick: Pick) {
  const needs = new Set<string>();
  const people = new Set<string>();
  const projects_ = new Set<string>();
  const edges: Edge[] = [];

  if (pick.kind === "need") {
    const need = capabilities.find((item) => item.id === pick.id);
    if (need) {
      needs.add(need.id);
      const evidence = need.evidence.map((e) => e.slug);
      evidence.forEach((slug) => projects_.add(slug));
      for (const id of need.people) {
        people.add(id);
        edges.push({ from: `need:${need.id}`, to: `person:${id}` });
        for (const slug of creditedOn[id] ?? []) {
          if (evidence.includes(slug)) edges.push({ from: `person:${id}`, to: `project:${slug}` });
        }
      }
    }
  }

  if (pick.kind === "person") {
    people.add(pick.id);
    for (const need of capabilities) {
      if (need.people.includes(pick.id)) {
        needs.add(need.id);
        edges.push({ from: `need:${need.id}`, to: `person:${pick.id}` });
      }
    }
    for (const slug of creditedOn[pick.id] ?? []) {
      projects_.add(slug);
      edges.push({ from: `person:${pick.id}`, to: `project:${slug}` });
    }
  }

  if (pick.kind === "project") {
    projects_.add(pick.id);
    for (const id of personIds) {
      if ((creditedOn[id] ?? []).includes(pick.id)) {
        people.add(id);
        edges.push({ from: `person:${id}`, to: `project:${pick.id}` });
      }
    }
    for (const need of capabilities) {
      if (need.evidence.some((e) => e.slug === pick.id)) {
        needs.add(need.id);
        for (const id of need.people) {
          if (people.has(id)) edges.push({ from: `need:${need.id}`, to: `person:${id}` });
        }
      }
    }
  }

  return { needs, people, projects: projects_, edges };
}

/** What lands in your hands: from the engagement or offer the need points at. */
function deliverablesFor(needId: string): string[] {
  const need = capabilities.find((item) => item.id === needId);
  if (!need) return [];
  const slug = need.href.startsWith("/missions/") ? need.href.replace("/missions/", "") : null;
  const mission = slug ? missionBySlug(slug) : null;
  if (mission) return mission.deliverables.slice(0, 3);
  const offer = ladder.find((item) => item.id === need.ladderId);
  return offer ? [offer.body, offer.credit] : [];
}

/** The published address of a project, shown as the node's second line. */
function domainOf(project: { scope: string; urls: { href: string }[] }) {
  const url = project.urls[0]?.href;
  if (!url) return project.scope;
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

/** A project with no recovered image still gets a mark, never a hole. */
function ProjectMark({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return <span className="bpx-cover-mark">{initials}</span>;
}

export function Explorer({ heading }: { heading?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const [pick, setPick] = useState<Pick>({ kind: "need", id: capabilities[0].id });
  const active = useMemo(() => resolve(pick), [pick]);

  const boardRef = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const [paths, setPaths] = useState<{ id: string; d: string }[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const register = useCallback(
    (key: string) => (element: Element | null) => {
      if (element) nodes.current.set(key, element as HTMLElement);
      else nodes.current.delete(key);
    },
    [],
  );

  const draw = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    const box = board.getBoundingClientRect();
    setSize({ w: box.width, h: box.height });
    const next: { id: string; d: string }[] = [];
    for (const edge of active.edges) {
      const a = nodes.current.get(edge.from)?.getBoundingClientRect();
      const b = nodes.current.get(edge.to)?.getBoundingClientRect();
      if (!a || !b) continue;
      const x1 = a.right - box.left + 10;
      const y1 = a.top + a.height / 2 - box.top;
      const x2 = b.left - box.left - 10;
      const y2 = b.top + b.height / 2 - box.top;
      const bend = Math.max(40, (x2 - x1) * 0.5);
      next.push({
        id: `${edge.from}>${edge.to}`,
        d: `M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + bend).toFixed(1)} ${y1.toFixed(1)} ${(x2 - bend).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      });
    }
    setPaths(next);
  }, [active]);

  useLayoutEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const observer = new ResizeObserver(() => draw());
    observer.observe(board);
    document.fonts?.ready.then(draw).catch(() => {});
    return () => observer.disconnect();
  }, [draw]);

  const on = (kind: Kind, id: string) => pick.kind === kind && pick.id === id;
  const cls = (kind: Kind, id: string, lit: boolean) =>
    ["bpx-node", `bpx-node-${kind}`, on(kind, id) ? "is-on" : "", lit ? "is-lit" : "is-dim"]
      .filter(Boolean)
      .join(" ");

  /* ── The detail for whatever is selected ── */
  const need = pick.kind === "need" ? capabilities.find((item) => item.id === pick.id) : null;
  const person = pick.kind === "person" ? getSpecialist(pick.id) : null;
  const project = pick.kind === "project" ? getProject(pick.id) : null;
  const offer = need ? ladder.find((item) => item.id === need.ladderId) : null;

  return (
    <div className="bpx">
      {heading}

      <div ref={boardRef} className="bpx-board">
        <svg className="bpx-lines" width={size.w} height={size.h} aria-hidden="true" focusable="false">
          <AnimatePresence>
            {paths.map((path) => (
              <motion.path
                key={path.id}
                d={path.d}
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.55, ease }}
              />
            ))}
          </AnimatePresence>
        </svg>

        <div className="bpx-col bpx-col-needs">
          <p className="bpx-col-title">You need to</p>
          <ul>
            {capabilities.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  ref={register(`need:${item.id}`)}
                  onClick={() => setPick({ kind: "need", id: item.id })}
                  aria-pressed={on("need", item.id)}
                  className={cls("need", item.id, active.needs.has(item.id))}
                >
                  {item.need}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="bpx-col bpx-col-people">
          <p className="bpx-col-title">Engineers who do it</p>
          <ul>
            {personIds.map((id) => {
              const member = getSpecialist(id);
              return (
                <li key={id}>
                  <Link
                    href={`/team/${id}`}
                    ref={register(`person:${id}`)}
                    onMouseEnter={() => setPick({ kind: "person", id })}
                    onFocus={() => setPick({ kind: "person", id })}
                    aria-current={on("person", id) ? "true" : undefined}
                    className={cls("person", id, active.people.has(id))}
                  >
                    <Portrait person={member} sizes="36px" className="bpx-face" />
                    <span className="bpx-node-text">
                      <span className="bpx-node-name">{member.name}</span>
                      <span className="bpx-node-sub">{member.role}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="bpx-col bpx-col-work">
          <p className="bpx-col-title">Where it has been done</p>
          <ul>
            {projectIds.map((id) => {
              const item = getProject(id);
              return (
                <li key={id}>
                  <Link
                    href={item.lotSlug ? `/work/${item.lotSlug}` : (item.urls[0]?.href ?? "/work")}
                    ref={register(`project:${id}`)}
                    onMouseEnter={() => setPick({ kind: "project", id })}
                    onFocus={() => setPick({ kind: "project", id })}
                    aria-current={on("project", id) ? "true" : undefined}
                    className={cls("project", id, active.projects.has(id))}
                  >
                    <span className="bpx-cover">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt=""
                          className="bpx-cover-img"
                          style={{ objectFit: item.imageFit ?? "cover" }}
                          loading="lazy"
                        />
                      ) : (
                        <ProjectMark name={item.name} />
                      )}
                    </span>
                    <span className="bpx-node-text">
                      <span className="bpx-node-name">{item.name}</span>
                      <span className="bpx-node-sub">{domainOf(item)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="bpx-detail" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${pick.kind}:${pick.id}`}
            className="bpx-detail-in"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease }}
          >
            {need ? (
              <>
                <div className="bpx-detail-main">
                  <h3 className="bpx-detail-title">{need.need}</h3>
                  <p className="bpx-detail-text">{need.involves}</p>
                  <div className="bp-chips">
                    {need.practice.map((item) => (
                      <span key={item} className="bp-chip bp-chip-mist">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="bpx-detail-side">
                  <p className="bpx-detail-label">What lands in your hands</p>
                  <ul className="bpx-ticks">
                    {deliverablesFor(need.id).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="bpx-detail-foot">
                  {offer ? (
                    <p className="bpx-offer">
                      <span>Usually starts with</span>
                      <strong>{offer.name}</strong>
                      <em>{offer.price}</em>
                    </p>
                  ) : null}
                  <Link href={need.href} className="bp-btn bp-btn-quiet">
                    How this works
                  </Link>
                  <Link href="/start" className="bp-btn bp-btn-pulse">
                    Start a project
                    <span className="bp-btn-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </>
            ) : null}

            {person ? (
              <>
                <div className="bpx-detail-main">
                  <h3 className="bpx-detail-title">{person.name}</h3>
                  <p className="bpx-detail-text">{person.bio}</p>
                  <div className="bp-chips">
                    {person.focus.map((item) => (
                      <span key={item} className="bp-chip bp-chip-mist">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="bpx-detail-side">
                  <p className="bpx-detail-label">On their profile</p>
                  <ul className="bpx-ticks">
                    {person.record.slice(0, 3).map((entry) => (
                      <li key={entry.org + entry.line}>
                        <strong>{entry.org}.</strong> {entry.line}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bpx-detail-foot">
                  <p className="bpx-offer">
                    <span>{person.role}</span>
                    <strong>{person.years}</strong>
                  </p>
                  <Link href={`/team/${person.id}`} className="bp-btn bp-btn-pulse">
                    View profile
                    <span className="bp-btn-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </>
            ) : null}

            {project ? (
              <>
                {project.image ? (
                  <figure className="bpx-detail-figure">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={project.image}
                      alt={`${project.name} — ${project.scope}`}
                      style={{ objectFit: project.imageFit ?? "cover" }}
                      loading="lazy"
                    />
                  </figure>
                ) : null}
                <div className="bpx-detail-main">
                  <h3 className="bpx-detail-title">{project.name}</h3>
                  <p className="bpx-detail-sub">{project.scope}</p>
                  <p className="bpx-detail-text">
                    {projectStatusLabel[project.status]} ·{" "}
                    {project.people.length > 0
                      ? `${project.people.length} named ${project.people.length === 1 ? "engineer" : "engineers"}`
                      : "No named engineer recovered"}
                  </p>
                  {project.work.length > 0 ? (
                    <>
                      <p className="bpx-detail-label">More work we did</p>
                      <ul className="bpx-ticks">
                        {project.work.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
                <div className="bpx-detail-side">
                  <p className="bpx-detail-label">Addresses</p>
                  {project.urls.length > 0 ? (
                    <ul className="bpx-links">
                      {project.urls.map((url) => (
                        <li key={url.href}>
                          <a href={url.href} target="_blank" rel="noopener noreferrer">
                            {url.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="bpx-detail-text">No published address for this one.</p>
                  )}
                  {project.collaborators.length > 0 ? (
                    <>
                      <p className="bpx-detail-label">In the room</p>
                      <ul className="bpx-ticks">
                        {project.collaborators.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
                <div className="bpx-detail-foot">
                  <p className="bpx-offer">
                    <span>Status</span>
                    <strong>{projectStatusLabel[project.status]}</strong>
                  </p>
                  {project.lotSlug ? (
                    <Link href={`/work/${project.lotSlug}`} className="bp-btn bp-btn-pulse">
                      Open the case
                      <span className="bp-btn-arrow" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  ) : (
                    <Link href="/work" className="bp-btn bp-btn-quiet">
                      See the work
                    </Link>
                  )}
                </div>
              </>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}