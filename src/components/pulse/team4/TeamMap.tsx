"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { tieLabel, type Lens, type MapPerson, type Mode, type TeamMap as Data, type Tie } from "./data";
import { BrandMark } from "@/components/BrandMark";
import { hrefWith, select, useSearch } from "./url";
import s from "./team4.module.css";

type Nodes = Record<string, ReactNode>;

/* The stage is drawn on a 1000 × 660 board; every position is a percentage. */
const W = 1000;
const H = 560;
const TILE_H = 150;
const SKILL_Y = 6;
const HUB_Y = 19;
const PROJECT_Y = 83;

const modes: { id: Mode; label: string }[] = [
  { id: "need", label: "Need" },
  { id: "tech", label: "Technology" },
  { id: "skill", label: "Discipline" },
];

const spread = (count: number, index: number, max: number, span: number) =>
  50 + (index - (count - 1) / 2) * (count > 1 ? Math.min(max, span / (count - 1)) : 0);

function arrange(lens: Lens, people: MapPerson[]) {
  const on = lens.people;
  const place: Record<string, { x: number; y: number; s: number; on: boolean }> = {};
  if (on.length <= 5) {
    on.forEach((id, i) => {
      place[id] = { x: spread(on.length, i, 18, 68), y: 43, s: 1, on: true };
    });
  } else {
    const top = Math.ceil(on.length / 2);
    on.forEach((id, i) => {
      const first = i < top;
      const count = first ? top : on.length - top;
      place[id] = {
        x: spread(count, first ? i : i - top, 19, 66),
        y: first ? 33 : 58,
        s: 0.62,
        on: true,
      };
    });
  }
  const off = people.filter((p) => !on.includes(p.id));
  const left = Math.ceil(off.length / 2);
  off.forEach((p, i) => {
    const first = i < left;
    const count = first ? left : off.length - left;
    place[p.id] = {
      x: first ? 4.5 : 95.5,
      y: spread(count, first ? i : i - left, 15.5, 76),
      s: 0.42,
      on: false,
    };
  });
  return place;
}

const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const mid = (y1 + y2) / 2;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}C${x1.toFixed(1)} ${mid.toFixed(1)} ${x2.toFixed(1)} ${mid.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
};

const at = (x: number, y: number, extra?: CSSProperties) =>
  ({ "--x": x.toFixed(2), "--y": y.toFixed(2), ...extra }) as CSSProperties;

function TieTag({ tie, long = false }: { tie: Tie; long?: boolean }) {
  const text = long ? (tie === "credit" ? "Project credit" : "Related study") : tieLabel[tie];
  return (
    <span className={s.tie} data-tie={tie}>
      {text}
    </span>
  );
}

function Peek({
  person,
  lens,
  faces,
  covers,
  names,
  head = true,
}: {
  person: MapPerson;
  lens: Lens;
  faces: Nodes;
  covers: Nodes;
  names: Map<string, string>;
  head?: boolean;
}) {
  const match =
    lens.mode === "project" ? person.work.find((w) => w.id === lens.id) : undefined;
  return (
    <div className={s.peek} key={person.id}>
      {head ? (
        <div className={s.peekHead}>
          <span className={s.peekFace} data-person={person.id}>
            {faces[person.id]}
          </span>
          <div>
            <h3>{person.name}</h3>
            <p>{person.role}</p>
            {match ? <TieTag tie={match.tie} long /> : null}
          </div>
        </div>
      ) : null}
      <ul className={s.strengths} aria-label={`${person.first}’s strengths`}>
        {person.strengths.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <ul className={s.stack} aria-label={`${person.first}’s stack`}>
        {person.stack.map((tech) => (
          <li key={tech.name}>
            {tech.href ? (
              <Link href={tech.href}>
                <BrandMark name={tech.name} size={18} />
                {tech.name}
              </Link>
            ) : (
              <span>
                <BrandMark name={tech.name} size={18} />
                {tech.name}
              </span>
            )}
          </li>
        ))}
      </ul>
      {person.work.length ? (
        <ul className={s.work} aria-label="Linked work">
          {person.work.map((work) => (
            <li key={work.id}>
              <Link href={"/work/" + work.id}>
                <span className={s.workCover}>{covers[work.id]}</span>
                <b>{names.get(work.id)}</b>
                <TieTag tie={work.tie} />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <Link href={"/team/" + person.id} className={s.profile}>
        {person.first}’s full profile <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

export function TeamMap({
  data,
  faces,
  covers,
  initial,
  studyLine,
}: {
  data: Data;
  faces: Nodes;
  covers: Nodes;
  initial: string;
  studyLine: string;
}) {
  const { people, lenses } = data;
  const search = useSearch(initial);
  const [tab, setTab] = useState<Mode | null>(null);
  const rail = useRef<HTMLDivElement>(null);

  const params = new URLSearchParams(search);
  const find = (mode: Mode, id: string | null) =>
    id ? lenses.find((l) => l.mode === mode && l.id === id) : undefined;
  const lens =
    find("project", params.get("project")) ??
    find("tech", params.get("tech")) ??
    find("skill", params.get("skill")) ??
    find("need", params.get("need")) ??
    lenses[0];
  const mode = tab ?? (lens.mode === "project" ? "need" : lens.mode);
  const byId = new Map(people.map((p) => [p.id, p]));
  const names = new Map(data.projects.map((p) => [p.id, p.name]));
  const chosen = byId.get(params.get("person") ?? "") ?? byId.get(lens.people[0])!;
  const group = lens.people.map((id) => byId.get(id)!);
  const pile = group.includes(chosen) ? group : [chosen, ...group];

  const lensValues = (target: Lens) => ({
    need: target.mode === "need" ? target.id : "",
    tech: target.mode === "tech" ? target.id : "",
    skill: target.mode === "skill" ? target.id : "",
    project: target.mode === "project" ? target.id : "",
    person: "",
  });
  const go = (values: Record<string, string>) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    select(values);
  };

  /* On a phone the choices swipe sideways: keep the chosen one in view. */
  useEffect(() => {
    const row = rail.current;
    const active = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: active.offsetLeft - 20, behavior: "auto" });
  }, [lens.key, mode]);

  /* Stage geometry */
  const place = arrange(lens, people);
  const skillX = lens.skills.map((_, i) => spread(lens.skills.length, i, 21, 62));
  const projectX = lens.projects.map((_, i) => spread(lens.projects.length, i, 17, 68));
  const labelGap = lens.mode === "project" ? 66 : 40;
  const wires: { d: string; kind: "hub" | Tie }[] = [];
  skillX.forEach((x) =>
    wires.push({ d: curve(x * 10, (SKILL_Y / 100) * H + 24, W / 2, (HUB_Y / 100) * H), kind: "hub" }),
  );
  group.forEach((person) => {
    const spot = place[person.id];
    const cy = (spot.y / 100) * H;
    const half = (TILE_H / 2) * spot.s;
    wires.push({ d: curve(W / 2, (HUB_Y / 100) * H, spot.x * 10, cy - half - 6), kind: "hub" });
    lens.projects.forEach((project, i) => {
      const link = person.work.find((w) => w.id === project.id);
      if (link)
        wires.push({
          d: curve(spot.x * 10, cy + half + labelGap, projectX[i] * 10, (PROJECT_Y / 100) * H - 42),
          kind: link.tie,
        });
    });
  });
  const ties = new Set(lens.projects.map((p) => p.tie));

  return (
    <div className={s.map}>
      {/* ── The finder ── */}
      <div className={s.finder}>
        <div className={s.modes} role="group" aria-label="Find people by">
          {modes.map((item) => {
            const first = lenses.find((l) => l.mode === item.id && l.listed);
            return (
              <a
                key={item.id}
                href={first ? hrefWith(search, lensValues(first)) : "#map"}
                aria-current={mode === item.id ? "true" : undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  setTab(item.id);
                }}
              >
                {item.label}
              </a>
            );
          })}
        </div>
        <div className={s.rail} data-mode={mode} ref={rail}>
          {lens.mode === "project" ? (
            <a
              className={s.choice}
              aria-current="true"
              href={hrefWith(search, lensValues(lenses[0]))}
              onClick={go(lensValues(lenses[0]))}
            >
              {lens.label}
              <span className={s.clear} aria-hidden="true">
                ×
              </span>
              <span className="bp-sr"> (clear this project)</span>
            </a>
          ) : null}
          {lenses
            .filter((l) => l.mode === mode && (l.listed || l.key === lens.key))
            .map((item) => (
              <a
                key={item.key}
                className={s.choice}
                href={hrefWith(search, lensValues(item))}
                aria-current={item.key === lens.key ? "true" : undefined}
                onClick={(event) => {
                  go(lensValues(item))(event);
                  setTab(null);
                }}
              >
                {item.label}
              </a>
            ))}
        </div>
      </div>

      <div className={s.board}>
        <div className={s.boardMain}>
          <p className={s.line} role="status">
            {lens.line}{" "}
            {lens.href ? (
              <Link href={lens.href}>
                {lens.hrefLabel} <span aria-hidden="true">→</span>
              </Link>
            ) : null}
          </p>

          {/* ── Wide screens: the living map ── */}
          <div className={s.stage}>
            <div className={s.stageIn}>
              <div className={s.wires} key={lens.key} aria-hidden="true">
                <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
                  {wires.map((wire, i) => (
                    <path key={i} d={wire.d} data-kind={wire.kind} />
                  ))}
                </svg>
              </div>

              <ul className={s.skills} aria-label="What this group covers">
                {lens.skills.map((skill, i) => (
                  <li key={lens.key + skill} className={s.spot} style={at(skillX[i], SKILL_Y)}>
                    <span className={s.skill} style={{ animationDelay: `${i * 60}ms` }}>
                      <BrandMark name={skill} size={18} />
                      {skill}
                    </span>
                  </li>
                ))}
              </ul>
              <span className={s.spot} style={at(50, HUB_Y)} aria-hidden="true">
                <i className={s.hub} key={lens.key} />
              </span>

              <ul className={s.cast} aria-label="The team">
                {people.map((person) => {
                  const spot = place[person.id];
                  const match =
                    lens.mode === "project"
                      ? person.work.find((w) => w.id === lens.id)
                      : undefined;
                  const values = { person: person.id };
                  return (
                    <li
                      key={person.id}
                      className={s.spot}
                      style={at(spot.x, spot.y, { zIndex: spot.on ? 3 : 1 })}
                    >
                      <a
                        className={s.node}
                        href={hrefWith(search, values)}
                        onClick={go(values)}
                        data-on={spot.on || undefined}
                        data-person={person.id}
                        aria-current={chosen.id === person.id ? "true" : undefined}
                        aria-label={`${person.name}, ${person.role}${spot.on ? "" : " (not in this group)"}`}
                        style={{ "--s": spot.s } as CSSProperties}
                      >
                        <span className={s.nodeFace}>{faces[person.id]}</span>
                        <span className={s.nodeName}>
                          {person.name}
                          {match ? <TieTag tie={match.tie} long /> : null}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>

              <ul className={s.projects} aria-label="Linked work">
                {lens.projects.map((project, i) => (
                  <li key={project.id} className={s.spot} style={at(projectX[i], PROJECT_Y)}>
                    <Link href={"/work/" + project.id} className={s.project}>
                      <span className={s.projectCover}>{covers[project.id]}</span>
                      <b>{names.get(project.id)}</b>
                      <TieTag tie={project.tie} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ── Phones: the same answer as a stack ── */}
          <div className={s.pile}>
            <ul className={s.pileSkills} aria-label="What this group covers">
              {lens.skills.map((skill) => (
                <li key={skill}>
                  <BrandMark name={skill} size={18} />
                  {skill}
                </li>
              ))}
            </ul>
            <ul className={s.pilePeople}>
              {pile.map((person) => {
                const open = chosen.id === person.id;
                const match =
                  lens.mode === "project"
                    ? person.work.find((w) => w.id === lens.id)
                    : undefined;
                return (
                  <li key={person.id} data-open={open || undefined}>
                    <a
                      className={s.pileHead}
                      href={hrefWith(search, { person: person.id })}
                      onClick={go({ person: person.id })}
                      aria-expanded={open}
                    >
                      <span className={s.pileFace} data-person={person.id}>
                        {faces[person.id]}
                      </span>
                      <span className={s.pileText}>
                        <b>{person.name}</b>
                        <span>{person.role}</span>
                        {match ? <TieTag tie={match.tie} long /> : null}
                      </span>
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M5 8l5 5 5-5" />
                      </svg>
                    </a>
                    {open ? (
                      <Peek
                        person={person}
                        lens={lens}
                        faces={faces}
                        covers={covers}
                        names={names}
                        head={false}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>

          <p className={s.legend}>
            {ties.has("credit") ? (
              <span data-tie="credit">
                <i aria-hidden="true" /> Credit
              </span>
            ) : null}
            {ties.has("study") ? (
              <span data-tie="study">
                <i aria-hidden="true" /> Study
              </span>
            ) : null}
            {ties.has("study") ? <em>{studyLine}</em> : null}
          </p>
        </div>

        <aside className={s.dock} aria-label={`About ${chosen.name}`}>
          <Peek person={chosen} lens={lens} faces={faces} covers={covers} names={names} />
        </aside>
      </div>
    </div>
  );
}
