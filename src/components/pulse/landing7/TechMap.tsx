"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { BuildData } from "../landing6/b/data";
import { useSeen } from "../landing6/b/useSeen";
import { BrandMark } from "@/components/BrandMark";
import s from "./techmap.module.css";

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

type Point = [number, number];
type Geometry = {
  width: number;
  height: number;
  nodes: Record<string, Point>;
  groups: Record<string, Point>;
};

/**
 * A capability map (first built for the previous homepage): five disciplines on the left, the published
 * technologies by group on the right. Choosing a discipline draws its
 * connections and shows its example record and the engagement it starts with.
 * The lines are measured from the laid-out page; without a script the chosen
 * discipline's technologies are still marked and every detail is in the HTML.
 */
export function TechMap({ data }: { data: BuildData }) {
  const [pick, setPick] = useState(data.disciplines[0].id);
  const [expanded, setExpanded] = useState(false);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const map = useRef<HTMLDivElement>(null);
  const nodes = useRef<Record<string, HTMLElement | null>>({});
  const groups = useRef<Record<string, HTMLElement | null>>({});
  const phase = useSeen(map);
  const active = data.disciplines.find((item) => item.id === pick) ?? data.disciplines[0];

  useEffect(() => {
    const root = map.current;
    if (!root) return;
    const measure = () => {
      const box = root.getBoundingClientRect();
      const at = (el: HTMLElement | null, side: "left" | "right"): Point | null => {
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return [
          Math.round((side === "left" ? rect.left : rect.right) - box.left),
          Math.round(rect.top + rect.height / 2 - box.top),
        ];
      };
      const next: Geometry = {
        width: Math.round(box.width),
        height: Math.round(box.height),
        nodes: {},
        groups: {},
      };
      for (const [id, el] of Object.entries(nodes.current)) {
        const point = at(el, "right");
        if (point) next.nodes[id] = point;
      }
      for (const [id, el] of Object.entries(groups.current)) {
        const point = at(el, "left");
        if (point) next.groups[id] = point;
      }
      setGeo(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const wire = (from: Point, to: Point) => {
    const mid = (from[0] + to[0]) / 2;
    return `M${from[0]} ${from[1]} C${mid} ${from[1]} ${mid} ${to[1]} ${to[0]} ${to[1]}`;
  };

  return (
    <div className={s.map} ref={map} data-phase={phase}>
      <fieldset className={s.nodes}>
        <legend className={s.sr}>Discipline</legend>
        {data.disciplines.map((item) => (
          <label
            key={item.id}
            className={s.node}
            data-on={item.id === pick || undefined}
            ref={(el) => {
              nodes.current[item.id] = el;
            }}
          >
            <input
              type="radio"
              name="l7-discipline"
              value={item.id}
              checked={item.id === pick}
              onChange={() => {
                setPick(item.id);
                const label = nodes.current[item.id];
                const list = label?.parentElement;
                if (label && list && list.scrollWidth > list.clientWidth) {
                  const shift = label.getBoundingClientRect().left - list.getBoundingClientRect().left;
                  list.scrollBy({ left: shift - (list.clientWidth - label.offsetWidth) / 2 });
                }
              }}
            />
            <b>{item.name}</b>
            <span>{item.practice.join(" · ")}</span>
          </label>
        ))}
      </fieldset>

      {geo ? (
        <svg
          className={s.lines}
          viewBox={`0 0 ${geo.width} ${geo.height}`}
          width={geo.width}
          height={geo.height}
          aria-hidden="true"
        >
          {data.disciplines.flatMap((item) =>
            item.groups.map((group) => {
              const from = geo.nodes[item.id];
              const to = geo.groups[group];
              return from && to ? (
                <path key={`${item.id}-${group}`} className={s.faint} d={wire(from, to)} />
              ) : null;
            })
          )}
          {active.groups.map((group, index) => {
            const from = geo.nodes[active.id];
            const to = geo.groups[group];
            return from && to ? (
              <g key={`${active.id}-${group}`}>
                <path
                  className={s.live}
                  pathLength={1}
                  d={wire(from, to)}
                  style={{ animationDelay: `${index * 80}ms` }}
                />
                <path
                  className={s.signal}
                  pathLength={1}
                  d={wire(from, to)}
                  style={{ animationDelay: `${180 + index * 80}ms` }}
                />
              </g>
            ) : null;
          })}
        </svg>
      ) : null}

      <div
        className={s.tech}
        data-filtered={(!!geo && active.tech.length > 0 && !expanded) || undefined}
      >
        <p className={s.label}>
          <span className={s.key}>
            <Glyph kind="project" /> projects and studies
            <Glyph kind="person" /> people
          </span>
        </p>
        {data.groups.map((group) => {
          const on = active.groups.includes(group.id);
          return (
            <div key={group.id} className={s.group} data-on={on || undefined}>
              <span
                className={s.groupName}
                ref={(el) => {
                  groups.current[group.id] = el;
                }}
              >
                <i aria-hidden="true" />
                {group.id}
              </span>
              <ul className={s.chips}>
                {group.items.map((tech) => (
                  <li key={tech.id}>
                    <Link
                      href={tech.href}
                      className={s.chip}
                      data-on={active.tech.includes(tech.id) || undefined}
                      aria-label={`${tech.name}: ${tech.projects ? `${tech.projects} project records, ` : ""}${tech.people} specialists`}
                    >
                      <BrandMark name={tech.name} size={24} />
                      <b>{tech.name}</b>
                      {tech.projects ? (
                        <span>
                          <Glyph kind="project" />
                          {tech.projects}
                        </span>
                      ) : null}
                      <span>
                        <Glyph kind="person" />
                        {tech.people}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {geo && active.tech.length > 0 && (
          <button
            type="button"
            aria-expanded={expanded}
            className={s.toggle}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Show selected tools" : "Show all technologies"}
            <span aria-hidden="true">{expanded ? "−" : "+"}</span>
          </button>
        )}
      </div>

      {data.disciplines.map((item) => (
        <div
          key={item.id}
          className={s.detail}
          hidden={item.id !== pick}
          role="group"
          aria-label={item.name}
        >
          <div className={s.cell}>
            <p className={s.covers}>{item.covers}</p>
          </div>
          {item.example ? (
            <Link href={item.example.href} className={`${s.cell} ${s.cellLink}`}>
              <p className={s.cap}>{item.example.kind}</p>
              <p className={s.big}>{item.example.name}</p>
              <p className={s.go}>
                Read how it is engineered
                <Arrow />
              </p>
            </Link>
          ) : null}
          <Link href={item.start.href} className={`${s.cell} ${s.cellLink}`}>
            <p className={s.cap}>Starts with</p>
            <p className={s.big}>
              {item.start.name}
              <span className={s.price}>
                {item.start.was ? <s>{item.start.was}</s> : null}
                {item.start.amount}
              </span>
            </p>
            <p className={s.go}>
              {item.start.meter} · See what’s included
              <Arrow />
            </p>
          </Link>
        </div>
      ))}

      <p className={s.links}>
        <Link href="/services">
          Explore all services
          <Arrow />
        </Link>
        <Link href="/technologies">
          Browse by technology
          <Arrow />
        </Link>
      </p>
    </div>
  );
}

function Glyph({ kind }: { kind: "project" | "person" }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      {kind === "project" ? (
        <path d="M2.5 1.5h5l2 2v7h-7zM4.5 6h3M4.5 8h3" />
      ) : (
        <path d="M6 5.75a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM2 10.5c.4-2 1.9-3 4-3s3.600 1 4 3" />
      )}
    </svg>
  );
}
