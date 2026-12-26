"use client";

import "@/app/pulse-explorer.css";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  needs as capabilities,
  capabilitiesForPerson,
} from "@/content/capabilities";
import { ladder } from "@/content/ladder";
import { missionBySlug } from "@/content/missions";
import { affiliationOf, getSpecialist } from "@/content/specialists";
import { getProject, projectStatusLabel } from "@/content/projects";
import { BrandMark } from "@/components/BrandMark";
import { ProjectCover } from "./Poster";
import { discipline } from "./people/portfolio";
import { Portrait } from "./Portrait";

import {
  personIds,
  pool,
  rowsFor,
  shuffle,
  resolve,
  type Selection as Pick,
  type Kind,
} from "./network";
import { NetworkDetail, Legend } from "./NetworkDetail";
import type { StartEnquiry } from "./useHomePath";

const ease = [0.2, 0.7, 0.1, 1] as const;

/** What you get: from the engagement or offer the need points at. */
function deliverablesFor(needId: string): string[] {
  const need = capabilities.find((item) => item.id === needId);
  if (!need) return [];
  const slug = need.href.startsWith("/missions/")
    ? need.href.replace("/missions/", "")
    : null;
  const mission = slug ? missionBySlug(slug) : null;
  if (mission) return mission.deliverables.slice(0, 3);
  const offer = ladder.find((item) => item.id === need.ladderId);
  return offer ? [offer.body, offer.credit] : [];
}

export function Explorer({
  heading,
  initialNeed = capabilities[0].id,
  onNeedChange,
  onStart,
}: {
  heading?: React.ReactNode;
  initialNeed?: string;
  onNeedChange?: (id: string) => void;
  onStart?: StartEnquiry;
}) {
  const reduce = useReducedMotion();
  const [pick, setPick] = useState<Pick>({
    kind: "need",
    id: initialNeed,
  });
  const [source, setSource] = useState(pick);
  const [order, setOrder] = useState(pool);
  const compact = Boolean(onStart);
  const [previousNeed, setPreviousNeed] = useState(initialNeed);
  const [preview, setPreview] = useState<Pick | null>(null);
  if (previousNeed !== initialNeed) {
    setPreviousNeed(initialNeed);
    const next: Pick = { kind: "need", id: initialNeed };
    setPick(next);
    setSource(next);
    setPreview(null);
  }
  const goal =
    capabilities.find((n) => n.id === initialNeed) ?? capabilities[0];
  const members = compact ? goal.people : personIds;
  const [replay, setReplay] = useState(0);
  const [mixed, setMixed] = useState(false);
  const projectIds = useMemo(
    () => rowsFor(source, order, compact, !mixed),
    [source, order, compact, mixed]
  );
  const active = useMemo(() => resolve(preview ?? pick), [pick, preview]);
  function inspect(next: Pick) {
    if (compact) setPreview(next);
    else choose(next);
  }
  function choose(next: Pick) {
    setPick(next);
    if (compact) setReplay((r) => r + 1);
    setPreview(null);
    if (next.kind === "need") onNeedChange?.(next.id);
    if (next.kind !== "project") {
      setMixed(false);
      setSource(next);
    }
  }
  useEffect(() => {
    const frame = requestAnimationFrame(() => setOrder(shuffle()));
    return () => cancelAnimationFrame(frame);
  }, []);

  const boardRef = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const [paths, setPaths] = useState<{ id: string; d: string; kind: string }[]>(
    []
  );
  const [size, setSize] = useState({ w: 0, h: 0 });

  const register = useCallback(
    (key: string) => (element: Element | null) => {
      if (element) nodes.current.set(key, element as HTMLElement);
      else nodes.current.delete(key);
    },
    []
  );

  const draw = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    const box = board.getBoundingClientRect();
    setSize({ w: box.width, h: box.height });
    const next: typeof paths = [];
    for (const edge of active.edges) {
      const node = nodes.current.get(edge.from);
      const fromButton =
        compact && edge.kind !== "expertise"
          ? node?.parentElement?.querySelector(".bpx-projects-for")
          : undefined;
      const a = (fromButton ?? node)?.getBoundingClientRect();
      const target = nodes.current.get(edge.to);
      const b = (
        compact && edge.kind !== "expertise"
          ? target?.querySelector(".bpx-cover")
          : target
      )?.getBoundingClientRect();
      if (!a || !b || !a.width || !b.width || b.left <= a.right) continue;
      const inset = Math.min(10, (b.left - a.right) * 0.14);
      const x1 = a.right - box.left + inset;
      const y1 = a.top + a.height / 2 - box.top;
      const x2 = b.left - box.left - inset;
      const y2 = b.top + b.height / 2 - box.top;
      const bend = (x2 - x1) * 0.52;
      next.push({
        id: `${edge.from}>${edge.to}`,
        kind: edge.kind,
        d: `M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + bend).toFixed(1)} ${y1.toFixed(1)} ${(x2 - bend).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      });
    }
    setPaths(next);
  }, [active, compact]);

  useLayoutEffect(() => {
    draw();
  }, [draw, projectIds, goal]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const observer = new ResizeObserver(() => draw());
    observer.observe(board);
    nodes.current.forEach((node) => observer.observe(node));
    document.fonts?.ready.then(draw).catch(() => {});
    return () => observer.disconnect();
  }, [draw, projectIds]);

  const on = (kind: Kind, id: string) => pick.kind === kind && pick.id === id;
  const cls = (kind: Kind, id: string, lit: boolean) =>
    [
      "bpx-node",
      `bpx-node-${kind}`,
      on(kind, id) ? "is-on" : "",
      lit ? "is-lit" : "is-dim",
    ]
      .filter(Boolean)
      .join(" ");

  /* ── The detail for whatever is selected ── */
  const need =
    pick.kind === "need"
      ? capabilities.find((item) => item.id === pick.id)
      : null;
  const person = pick.kind === "person" ? getSpecialist(pick.id) : null;
  const project = pick.kind === "project" ? getProject(pick.id) : null;
  const offer = need ? ladder.find((item) => item.id === need.ladderId) : null;

  return (
    <div className={compact ? "bpx bpx-network" : "bpx"}>
      {heading}

      {!compact && <Legend />}
      <div
        ref={boardRef}
        className="bpx-board"
        onMouseLeave={() => setPreview(null)}
        onBlur={() => setPreview(null)}
        onKeyDown={(e) => {
          if (compact && e.key === "Escape")
            choose({ kind: "need", id: goal.id });
        }}
      >
        <svg
          className="bpx-lines"
          width={size.w}
          height={size.h}
          aria-hidden="true"
          focusable="false"
        >
          {paths.map((path, i) => (
            <g key={path.id} data-edge={path.kind} data-connection={path.id}>
              <motion.path
                d={path.d}
                initial={
                  reduce
                    ? false
                    : path.kind === "study"
                      ? { opacity: 0 }
                      : { pathLength: 0, opacity: 0 }
                }
                animate={
                  path.kind === "study"
                    ? { opacity: 1 }
                    : { pathLength: 1, opacity: 1 }
                }
                transition={{ duration: reduce ? 0 : 0.42, ease }}
              />
              {compact && (
                <path
                  key={goal.id + replay}
                  d={path.d}
                  pathLength="1"
                  className="bpx-travel"
                  style={{
                    animationDelay:
                      (path.kind === "expertise" ? 0.12 : 0.67) +
                      i * 0.048 +
                      "s",
                  }}
                />
              )}
            </g>
          ))}
        </svg>

        <div className="bpx-col bpx-col-needs">
          <p className="bpx-col-title">
            {compact ? "Your goal" : "You need to"}
          </p>
          {compact && (
            <label className="bpx-mobile-goal">
              <select
                aria-label="Business goal"
                value={goal.id}
                onChange={(e) => choose({ kind: "need", id: e.target.value })}
              >
                {capabilities.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.need}
                  </option>
                ))}
              </select>
            </label>
          )}
          <ul>
            {capabilities.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  ref={register(`need:${item.id}`)}
                  onClick={() => choose({ kind: "need", id: item.id })}
                  onMouseEnter={() => setPreview(null)}
                  aria-pressed={
                    compact ? item.id === goal.id : on("need", item.id)
                  }
                  className={cls("need", item.id, active.needs.has(item.id))}
                >
                  {item.need}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="bpx-col bpx-col-people">
          <p className="bpx-col-title">
            {compact ? "Who can help" : "People with these skills"}
          </p>
          <ul>
            {members.map((id) => {
              const member = getSpecialist(id);
              return (
                <li key={id}>
                  <Link
                    href={`/team/${id}`}
                    ref={register(`person:${id}`)}
                    onMouseEnter={() => {
                      if (window.matchMedia("(hover: hover)").matches)
                        inspect({ kind: "person", id });
                    }}
                    onFocus={(event) => {
                      if (
                        window.matchMedia("(min-width:941px)").matches ||
                        event.currentTarget.matches(":focus-visible")
                      )
                        inspect({ kind: "person", id });
                    }}
                    aria-current={on("person", id) ? "true" : undefined}
                    className={cls("person", id, active.people.has(id))}
                  >
                    <Portrait
                      person={member}
                      sizes="36px"
                      className="bpx-face"
                    />
                    <span className="bpx-node-text">
                      <span className="bpx-node-name">{member.name}</span>
                      <span className="bpx-node-sub">
                        {["fizza", "mehak", "najiullah", "hassan"].includes(id)
                          ? affiliationOf(member)
                          : discipline(member)}
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    aria-pressed={source.kind === "person" && source.id === id}
                    className="bpx-projects-for"
                    title={"Show projects for " + member.name}
                    onMouseEnter={() => setPreview(null)}
                    aria-label={"Show projects for " + member.name}
                    onClick={() =>
                      choose(
                        compact && source.kind === "person" && source.id === id
                          ? { kind: "need", id: goal.id }
                          : { kind: "person", id }
                      )
                    }
                  >
                    {compact ? (
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        aria-hidden
                      >
                        <circle cx="4" cy="10" r="2" />
                        <circle cx="16" cy="5" r="2" />
                        <circle cx="16" cy="15" r="2" />
                        <path d="m6 10 8-5m-8 5 8 5" />
                      </svg>
                    ) : (
                      "Projects ↓"
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="bpx-col bpx-col-work">
          <div className="bpx-col-title bpx-work-title">
            <span>Related projects</span>
            <button
              type="button"
              onClick={() => {
                let next = shuffle();
                if (
                  compact &&
                  rowsFor(source, next, true, false).join() ===
                    projectIds.join()
                )
                  next = next.reverse();
                setReplay((r) => r + 1);
                setMixed(true);
                setOrder(next);
                setPreview(null);
                setPick(source);
              }}
              aria-label="Shuffle projects"
            >
              <svg viewBox="0 0 20 20" aria-hidden>
                <path d="M2 5h2c5 0 7 10 12 10h2m-3-3 3 3-3 3M2 15h2c2 0 3-1 4-2.5M12 7c1-1.5 2-2 4-2h2m-3-3 3 3-3 3" />
              </svg>
              Shuffle
            </button>
          </div>
          <ul>
            {projectIds.map((id) => {
              const item = getProject(id);
              const credited = item.contributions.length > 0;
              return (
                <li key={id}>
                  <Link
                    href={
                      item.lotSlug
                        ? `/work/${item.lotSlug}`
                        : (item.urls[0]?.href ?? "/work")
                    }
                    ref={register(`project:${id}`)}
                    onMouseEnter={() => {
                      if (window.matchMedia("(hover: hover)").matches)
                        inspect({ kind: "project", id });
                    }}
                    onFocus={(event) => {
                      if (
                        window.matchMedia("(min-width:941px)").matches ||
                        event.currentTarget.matches(":focus-visible")
                      )
                        inspect({ kind: "project", id });
                    }}
                    aria-current={on("project", id) ? "true" : undefined}
                    className={cls("project", id, active.projects.has(id))}
                  >
                    <span className="bpx-cover">
                      <ProjectCover project={item} />
                    </span>
                    <span className="bpx-node-text">
                      <span className="bpx-node-name">{item.name}</span>
                      <span
                        className={
                          credited
                            ? "bpx-node-sub bpx-credited"
                            : "bpx-node-sub"
                        }
                      >
                        {credited
                          ? "Verified credit"
                          : item.kind === "studio"
                            ? "Studio product"
                            : item.industry + " study"}
                      </span>
                    </span>
                  </Link>
                  {compact && (
                    <button
                      className="bpx-projects-for"
                      title={"Preview " + item.name}
                      onMouseEnter={() => setPreview(null)}
                      aria-label={"Preview " + item.name}
                      aria-pressed={on("project", id)}
                      onClick={() =>
                        choose(
                          on("project", id) ? source : { kind: "project", id }
                        )
                      }
                      type="button"
                    >
                      <span aria-hidden>{on("project", id) ? "−" : "+"}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {onStart ? (
        <>
          <Legend />
          <NetworkDetail
            goal={goal}
            pick={pick}
            onStart={(ref) =>
              onStart(
                source.kind === "person" ? { person: source.id, ...ref } : ref
              )
            }
            reset={() => choose({ kind: "need", id: goal.id })}
          />
        </>
      ) : (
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
                    <p className="bpx-detail-label">What you get</p>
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
                    <Link
                      href={`/start?capability=${need.capability}`}
                      className="bp-btn bp-btn-pulse"
                    >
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
                      {capabilitiesForPerson(person.id)
                        .slice(0, 3)
                        .map((entry) => (
                          <li key={entry.id}>
                            <Link href={entry.href}>{entry.need}</Link>
                          </li>
                        ))}
                    </ul>
                  </div>
                  <div className="bpx-detail-foot">
                    <p className="bpx-offer">
                      <span>{person.role}</span>
                      <strong>{affiliationOf(person)}</strong>
                    </p>
                    <Link
                      href={`/team/${person.id}`}
                      className="bp-btn bp-btn-pulse"
                    >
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
                  <figure className="bpx-detail-figure">
                    <ProjectCover project={project} />
                  </figure>
                  <div className="bpx-detail-main">
                    <h3 className="bpx-detail-title">{project.name}</h3>
                    <p className="bpx-detail-sub">{project.scope}</p>
                    <p className="bpx-detail-text">
                      {projectStatusLabel[project.status]} ·{" "}
                      {project.people.length > 0
                        ? `${project.people.length} named ${project.people.length === 1 ? "engineer" : "engineers"}`
                        : "See the technical approach"}
                    </p>
                    {project.work.length > 0 ? (
                      <>
                        <p className="bpx-detail-label">Engineering scope</p>
                        <ul className="bpx-ticks">
                          {project.work.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                  </div>
                  <div className="bpx-detail-side">
                    <p className="bpx-detail-label">Technologies</p>
                    <ul className="bpx-links">
                      {project.technologies.map((tech) => (
                        <li key={tech}>
                          <Link
                            href={`/work?technology=${encodeURIComponent(tech)}`}
                          >
                            <BrandMark name={tech} size={20} />
                            {tech}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bpx-detail-foot">
                    <p className="bpx-offer">
                      <span>Status</span>
                      <strong>{projectStatusLabel[project.status]}</strong>
                    </p>
                    {project.lotSlug ? (
                      <Link
                        href={`/work/${project.lotSlug}`}
                        className="bp-btn bp-btn-pulse"
                      >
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
      )}
    </div>
  );
}
