"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { Book, reducedMotion } from "./bits";
import type { GraphNeed, GraphNode } from "./data";
import s from "./Hero.module.css";

type Point = readonly [number, number];
type Slots = Record<number, Point[]>;

/* Where the chosen people and studies sit, in percent of the stage. */
const PEOPLE: Slots = {
  1: [[63, 50]],
  2: [[62, 30], [64, 70]],
  3: [[62, 20], [65, 50], [61, 80]],
  4: [[63, 13], [60, 38], [65, 62], [61, 87]],
};
const WORK: Slots = {
  1: [[86, 50]],
  2: [[84, 30], [88, 70]],
  3: [[81, 25], [92, 52], [80, 78]],
  4: [[80, 21], [95, 39], [79, 63], [94, 82]],
};
const row = (y: number): Slots => ({
  1: [[50, y]],
  2: [[30, y], [70, y]],
  3: [[18, y], [50, y], [82, y]],
  4: [[13, y], [38, y], [62, y], [87, y]],
});
const PEOPLE_M = row(13);
const WORK_M: Slots = {
  1: [[50, 62]],
  2: [[27, 62], [73, 62]],
  3: [[27, 47], [73, 47], [50, 82]],
  4: [[27, 47], [73, 47], [27, 82], [73, 82]],
};
/* Everyone else waits out of sight, where they will emerge from. */
const IDLE_PEOPLE: Point[] = [[63, 50]];
const IDLE_WORK: Point[] = [[88, 52]];
const IDLE_PEOPLE_M: Point = [50, 13];
const IDLE_WORK_M: Point = [50, 64];
/* The five choices: a column in the stage, each with a port on its right. */
const PORT_X = 51.5;
const portY = (index: number) => 47 + index * 10.4;
/* The colour field the studies sit on, as fractions of the stage. */
const FIELD = { x: 0.92, y: 0.52, r: 0.5, top: 0.3 };

type Placed = { on: boolean; d: Point; m: Point; order: number };

function arrange(need: GraphNeed, cast: { people: GraphNode[]; projects: GraphNode[] }) {
  const placed = new Map<string, Placed>();
  const place = (kind: "p" | "w", nodes: GraphNode[], chosen: GraphNode[], d: Slots, m: Slots, idle: Point[], idleM: Point) => {
    let spare = 0;
    nodes.forEach((node) => {
      const at = chosen.findIndex((item) => item.id === node.id);
      if (at >= 0)
        placed.set(kind + node.id, { on: true, d: d[chosen.length][at], m: m[chosen.length][at], order: at });
      else {
        const slot = idle[spare++ % idle.length];
        placed.set(kind + node.id, { on: false, d: slot, m: idleM, order: spare % 4 });
      }
    });
  };
  place("p", cast.people, need.people, PEOPLE, PEOPLE_M, IDLE_PEOPLE, IDLE_PEOPLE_M);
  place("w", cast.projects, need.projects, WORK, WORK_M, IDLE_WORK, IDLE_WORK_M);
  return placed;
}

/**
 * The first screen: one promise, one action, and the studio as a living
 * graph. Choosing a need brings forward the people who do that work and the
 * studies that show it, with the engagement to start with and its price.
 */
export function Hero({
  lines,
  sentence,
  phrase,
  needs,
  initial,
  cast,
  faces,
  covers,
}: {
  lines: readonly [string, string];
  sentence: string;
  /** The search phrase, part of the h1 for assistive technology and crawlers. */
  phrase: string;
  needs: GraphNeed[];
  initial: string;
  cast: { people: GraphNode[]; projects: GraphNode[] };
  faces: Record<string, ReactNode>;
  covers: Record<string, ReactNode>;
}) {
  const [active, setActive] = useState(initial);
  const [focus, setFocus] = useState<string | null>(null);
  const [box, setBox] = useState<{ w: number; h: number; mobile: boolean } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const index = Math.max(0, needs.findIndex((item) => item.id === active));
  const need = needs[index];
  const placed = arrange(need, cast);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new ResizeObserver(() =>
      setBox({
        w: node.clientWidth,
        h: node.clientHeight,
        mobile: window.matchMedia("(max-width: 1099px)").matches,
      }),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + needs.length) % needs.length;
    setActive(needs[next].id);
    const button = event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next];
    button?.focus();
    button?.scrollIntoView({ block: "nearest", inline: "center" });
  };

  const drift = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || reducedMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", (((event.clientX - rect.left) / rect.width) * 2 - 1).toFixed(3));
    event.currentTarget.style.setProperty("--my", (((event.clientY - rect.top) / rect.height) * 2 - 1).toFixed(3));
  };
  const settle = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty("--mx", "0");
    event.currentTarget.style.setProperty("--my", "0");
  };

  /* Lines are drawn once the stage has been measured, in its own pixels. */
  const paths = box
    ? need.edges.flatMap((edge) => {
        const from = edge.from === "need" ? null : placed.get("p" + edge.from);
        const to = placed.get((edge.from === "need" ? "p" : "w") + edge.to);
        if (!to || (edge.from !== "need" && !from)) return [];
        const pick = (item: Placed) => (box.mobile ? item.m : item.d);
        const start: Point = from ? pick(from) : box.mobile ? [50, -3] : [PORT_X, portY(index)];
        const end = pick(to);
        const [x1, y1, x2, y2] = [start[0] * box.w, start[1] * box.h, end[0] * box.w, end[1] * box.h].map(
          (value) => Math.round(value) / 100,
        );
        const d = box.mobile
          ? `M${x1} ${y1}C${x1} ${(y1 + y2) / 2},${x2} ${(y1 + y2) / 2},${x2} ${y2}`
          : `M${x1} ${y1}C${(x1 + x2) / 2} ${y1},${(x1 + x2) / 2} ${y2},${x2} ${y2}`;
        return [{ key: `${need.id}:${edge.from}:${edge.to}`, d, ends: [edge.from, edge.to] }];
      })
    : [];
  const lit = (id: string) =>
    !focus ||
    id === focus ||
    need.edges.some((edge) => (edge.from === focus && edge.to === id) || (edge.to === focus && edge.from === id));

  const lines2 = (tone: "under" | "over") =>
    box && (
      <svg className={s.lines} data-tone={tone} viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden>
        {tone === "over" && (
          <clipPath id="l4-field">
            {box.mobile ? (
              <rect x={0} y={box.h * FIELD.top} width={box.w} height={box.h} />
            ) : (
              <circle cx={box.w * FIELD.x} cy={box.h * FIELD.y} r={box.h * FIELD.r} />
            )}
          </clipPath>
        )}
        <g clipPath={tone === "over" ? "url(#l4-field)" : undefined}>
          {paths.map((path, i) => (
            <g
              key={path.key}
              data-dim={focus && !path.ends.includes(focus) ? "" : undefined}
              style={{ "--i": i } as CSSProperties}
            >
              <path className={s.line} d={path.d} pathLength={1} />
              <path className={s.pulse} d={path.d} pathLength={1} data-c={i % 2} />
            </g>
          ))}
        </g>
      </svg>
    );

  const node = (kind: "p" | "w", item: GraphNode) => {
    const at = placed.get(kind + item.id)!;
    const watch = at.on
      ? { onPointerEnter: () => setFocus(item.id), onPointerLeave: () => setFocus(null), onFocus: () => setFocus(item.id), onBlur: () => setFocus(null) }
      : {};
    return (
      <Link
        key={kind + item.id}
        href={item.href}
        className={s.node}
        data-kind={kind}
        data-on={at.on ? "" : undefined}
        data-dim={at.on && !lit(item.id) ? "" : undefined}
        tabIndex={at.on ? undefined : -1}
        aria-hidden={at.on ? undefined : true}
        {...watch}
        style={{ "--xd": at.d[0], "--yd": at.d[1], "--xm": at.m[0], "--ym": at.m[1], "--i": at.order } as CSSProperties}
      >
        <span className={s.par}>
          <span className={s.float}>
            <span className={s.pic}>{kind === "p" ? faces[item.id] : covers[item.id]}</span>
            <b>{item.name}</b>
          </span>
        </span>
      </Link>
    );
  };

  return (
    <section className={s.hero} aria-labelledby="l4-title">
      <div className={s.copy}>
        <h1 id="l4-title" className={s.h1} data-long={lines[0].length > 11 ? "" : undefined}>
          <span className={s.row}>
            <span>{lines[0]}</span>
          </span>{" "}
          <span className={s.row}>
            <span>
              <em>{lines[1]}.</em>
            </span>
          </span>
          <span className={s.phrase}> {phrase}</span>
        </h1>
        <p className={s.sentence}>{sentence}</p>
        <div className={s.result} aria-live="polite">
          <div className={s.ticket}>
            <p key={need.id}>
              <small>Start with</small>
              <strong>{need.start.name}</strong>
              <span>{need.start.meter}</span>
            </p>
            <p key={need.id + "-price"} className={s.price} data-long={need.start.price.length > 8 ? "" : undefined}>
              <strong>{need.start.price}</strong>
              {need.start.was && <s>{need.start.was}</s>}
            </p>
          </div>
        </div>
        <div className={s.actions}>
          <Book />
          <a href="#work" className={s.quiet}>
            See the work
            <svg viewBox="0 0 20 20" aria-hidden>
              <path d="M10 3v14m-6-6 6 6 6-6" />
            </svg>
          </a>
        </div>
      </div>

      <div className={s.needs} role="radiogroup" aria-label="What do you need?" onKeyDown={keys}>
        {needs.map((item, i) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={item.id === need.id}
            tabIndex={item.id === need.id ? 0 : -1}
            className={s.need}
            style={{ "--y": portY(i) } as CSSProperties}
            onClick={(event) => {
              setActive(item.id);
              event.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
            }}
          >
            {item.label}
            <i aria-hidden />
          </button>
        ))}
      </div>

      <div ref={stage} className={s.stage} onPointerMove={drift} onPointerLeave={settle}>
        {lines2("under")}
        <span className={s.field} aria-hidden />
        {lines2("over")}
        {cast.people.map((item) => node("p", item))}
        {cast.projects.map((item) => node("w", item))}
      </div>
    </section>
  );
}
