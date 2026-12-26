"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import type { MapGroup, MapNode } from "./data";
import { BrandMark } from "@/components/BrandMark";
import { brandLogo } from "@/lib/brand-marks";
import s from "./w4.module.css";

type Filter = "all" | "people" | "stack" | "related";
type Spot = { x: number; y: number };

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "people", label: "People" },
  { id: "stack", label: "Stack" },
  { id: "related", label: "Related work" },
];
/** Which groups a filter shows. The industry and capabilities travel with the stack. */
const SHOWS: Record<Filter, MapGroup[]> = {
  all: ["people", "stack", "field", "related"],
  people: ["people"],
  stack: ["stack", "field"],
  related: ["related"],
};
const FILTER_OF: Record<MapGroup, Filter> = { people: "people", stack: "stack", field: "stack", related: "related" };
const GROUP_TITLE: Record<MapGroup, string> = {
  people: "People",
  stack: "Stack",
  field: "Industry and capabilities",
  related: "Related work",
};

/* The drawing space of the map. Nodes are placed in percentages of it. */
const W = 1000;
const H = 660;

const spread = (i: number, n: number, step: number) => (i - (n - 1) / 2) * step;

/** The full map: people to the left, the stack above, the field below, related work to the right. */
function compass(group: MapGroup, i: number, n: number): Spot {
  const odd = i % 2 === 1;
  switch (group) {
    case "people":
      return { x: odd ? 21 : 9.5, y: 50 + spread(i, n, Math.min(23, 76 / Math.max(1, n - 1))) };
    case "related":
      return { x: odd ? 79 : 89.5, y: 50 + spread(i, n, Math.min(28, 70 / Math.max(1, n - 1))) };
    case "stack":
      return { x: 50 + spread(i, n, 11.5), y: odd ? 21 : 8 };
    case "field":
      return { x: 50 + spread(i, n, 12.5), y: odd ? 79 : 92 };
  }
}

/** One group on its own: a ring around the project. */
function ring(i: number, n: number): Spot {
  const start = n === 2 ? 180 : n % 2 === 0 ? -90 + 180 / n : -90;
  const angle = ((start + (i * 360) / n) * Math.PI) / 180;
  const far = n > 6 && i % 2 === 1;
  return { x: 50 + (far ? 41 : 32) * Math.cos(angle), y: 50 + (far ? 40 : 33) * Math.sin(angle) };
}

type Shown = { node: MapNode; spot: Spot } | { more: MapGroup; count: number; spot: Spot };

function arrange(nodes: MapNode[], filter: Filter): Shown[] {
  const groups = SHOWS[filter];
  if (filter !== "all") {
    const visible = nodes.filter((node) => groups.includes(node.group));
    return visible.map((node, i) => ({ node, spot: ring(i, visible.length) }));
  }
  return groups.flatMap((group): Shown[] => {
    const all = nodes.filter((node) => node.group === group);
    const first = all.filter((node) => node.primary);
    const rest = all.length - first.length;
    const n = first.length + (rest > 0 ? 1 : 0);
    const shown: Shown[] = first.map((node, i) => ({ node, spot: compass(group, i, n) }));
    if (rest > 0) shown.push({ more: group, count: rest, spot: compass(group, n - 1, n) });
    return shown;
  });
}

const at = (spot: Spot) => ({ "--x": spot.x, "--y": spot.y }) as CSSProperties;

function Spoke({ spot, i, hot, dim }: { spot: Spot; i: number; hot: boolean; dim: boolean }) {
  const dx = ((spot.x - 50) / 100) * W;
  const dy = ((spot.y - 50) / 100) * H;
  const length = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <g
      transform={`translate(${W / 2} ${H / 2}) rotate(${angle.toFixed(2)})`}
      className={s.spoke}
      data-hot={hot || undefined}
      data-dim={dim || undefined}
      style={{ "--i": i, "--len": `${length.toFixed(1)}px` } as CSSProperties}
    >
      <line x1="0" y1="0" x2={length.toFixed(1)} y2="0" />
      <circle r="5" className={i % 2 ? s.pulseMint : s.pulseCoral} />
    </g>
  );
}

export function ProjectMap({
  project,
  nodes,
  media,
  centre,
}: {
  project: { name: string; status: string; summary: string };
  nodes: MapNode[];
  /** A portrait or a cover for each node that has one, rendered on the server. */
  media: Record<string, ReactNode>;
  centre: ReactNode;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [active, setActive] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  // The connections spring out of the project the first time the map arrives.
  useEffect(() => {
    const el = stage.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.8) return;
    // Written straight to the element: React never renders this attribute, so it never resets it.
    el.dataset.armed = "";
    const release = () => delete el.dataset.armed;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        release();
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      release();
    };
  }, []);

  const shown = useMemo(() => arrange(nodes, filter), [nodes, filter]);
  const spots = useMemo(() => {
    const map = new Map<string, Spot>();
    for (const item of shown) if ("node" in item) map.set(item.node.key, item.spot);
    return map;
  }, [shown]);
  const current = nodes.find((node) => node.key === active && spots.has(node.key)) ?? null;

  const choose = (next: Filter) => {
    setFilter(next);
    setActive(null);
  };
  /** On a touch screen the first tap shows the line; the card carries the link. */
  const tap = (event: MouseEvent, key: string) => {
    if (active === key) return;
    if (window.matchMedia("(hover: none)").matches) event.preventDefault();
    setActive(key);
  };

  const face = (node: MapNode) => {
    const picture = media[node.key];
    if (node.tone === "person" || node.tone === "credit")
      return (
        <>
          <span className={s.nodeFace}>{picture}</span>
          <span className={s.nodeName}>{node.name.split(" ")[0]}</span>
          {node.tone === "credit" ? <span className={s.nodeCredit}>Credit</span> : null}
        </>
      );
    if (node.tone === "project")
      return (
        <>
          <span className={s.nodeCover}>{picture}</span>
          <span className={s.nodeName}>{node.name}</span>
        </>
      );
    return (
      <>
        {node.tone === "tech" && brandLogo(node.name) ? (
          <BrandMark name={node.name} size={20} />
        ) : (
          <i aria-hidden="true" />
        )}
        {node.name}
      </>
    );
  };

  const label = (node: MapNode) => `${node.name}. ${node.kind}. ${node.line}`;

  const groupsOnPhone = SHOWS[filter];

  return (
    <div className={s.map}>
      <div className={s.mapSide}>
        <h2 className={s.h2}>
          Everything <em>{project.name}</em> connects to.
        </h2>
        <div className={s.switch} role="group" aria-label="Show on the map">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              className={s.switchBtn}
              onClick={() => choose(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className={s.card} aria-live="polite" data-tone={current?.tone ?? "centre"}>
          <div key={current?.key ?? "centre"} className={s.cardIn}>
            {current && media[current.key] ? (
              <span className={current.tone === "project" ? s.cardCover : s.cardFace}>{media[current.key]}</span>
            ) : null}
            <p className={s.cardKind}>{current ? current.kind : project.status}</p>
            <p className={s.cardName}>{current ? current.name : project.name}</p>
            <p className={s.cardLine}>{current ? current.line : project.summary}</p>
            {current?.href && current.open ? (
              <Link href={current.href} className={s.cardLink}>
                {current.open} <span aria-hidden="true">→</span>
              </Link>
            ) : current ? null : (
              <p className={s.cardHint}>Hover, focus or tap anything on the map.</p>
            )}
          </div>
        </div>
      </div>

      {/* The graph: fine pointers and wide screens. */}
      <div className={s.stage} ref={stage} data-focus={current ? "" : undefined}>
        <svg className={s.lines} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          <g key={filter} className={s.linesIn}>
            {shown.map((item, i) => (
              <Spoke
                key={"node" in item ? item.node.key : `more-${item.more}`}
                spot={item.spot}
                i={i}
                hot={"node" in item && item.node.key === current?.key}
                dim={Boolean(current) && !("node" in item && item.node.key === current?.key)}
              />
            ))}
          </g>
        </svg>

        <div className={s.centre}>
          <span className={s.centreArt}>{centre}</span>
          <strong>{project.name}</strong>
        </div>

        {nodes.map((node, i) => {
          const spot = spots.get(node.key);
          const props = {
            className: s.node,
            "data-tone": node.tone,
            "data-off": spot ? undefined : "",
            "data-on": current?.key === node.key ? "" : undefined,
            style: { ...at(spot ?? { x: 50, y: 50 }), "--i": i } as CSSProperties,
            "aria-label": label(node),
            onMouseEnter: () => setActive(node.key),
            onFocus: () => setActive(node.key),
          };
          return node.href ? (
            <Link key={node.key} href={node.href} {...props} onClick={(event) => tap(event, node.key)}>
              {face(node)}
            </Link>
          ) : (
            <button key={node.key} type="button" {...props} onClick={() => setActive(node.key)}>
              {face(node)}
            </button>
          );
        })}
        {shown.map((item) =>
          "more" in item ? (
            <button
              key={`more-${item.more}`}
              type="button"
              className={`${s.node} ${s.nodeMore}`}
              style={at(item.spot)}
              onClick={() => choose(FILTER_OF[item.more])}
              aria-label={`Show all ${GROUP_TITLE[item.more].toLowerCase()}: ${item.count} more`}
            >
              +{item.count} more
            </button>
          ) : null,
        )}
      </div>

      {/* The same connections for a thumb: rows hanging from one line. */}
      <div className={s.tree}>
        {(["people", "stack", "field", "related"] as MapGroup[]).map((group) => {
          const all = nodes.filter((node) => node.group === group);
          if (all.length === 0) return null;
          const open = filter !== "all";
          const list = open ? all : all.filter((node) => node.primary);
          const rest = all.length - list.length;
          return (
            <section key={group} className={s.branch} data-group={group} hidden={!groupsOnPhone.includes(group)}>
              <h3 className={s.branchTitle}>{GROUP_TITLE[group]}</h3>
              <ul className={group === "people" ? s.rows : group === "related" ? s.covers : s.chips}>
                {list.map((node) => {
                  const inner =
                    group === "people" ? (
                      <>
                        <span className={s.rowFace}>{media[node.key]}</span>
                        <span className={s.rowText}>
                          <strong>{node.name}</strong>
                          <span>{node.tone === "credit" ? "Credited on this project" : "Relevant specialist"}</span>
                        </span>
                        <span className={s.rowGo} aria-hidden="true">
                          →
                        </span>
                      </>
                    ) : group === "related" ? (
                      <>
                        <span className={s.coverArt}>{media[node.key]}</span>
                        <strong>{node.name}</strong>
                      </>
                    ) : (
                      <>
                        {node.tone === "tech" && brandLogo(node.name) ? (
                          <BrandMark name={node.name} size={20} />
                        ) : (
                          <i aria-hidden="true" />
                        )}
                        {node.name}
                      </>
                    );
                  return (
                    <li key={node.key}>
                      {node.href ? (
                        <Link href={node.href} className={s.leaf} data-tone={node.tone}>
                          {inner}
                        </Link>
                      ) : (
                        <span className={s.leaf} data-tone={node.tone} data-plain="">
                          {inner}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {rest > 0 ? (
                <button type="button" className={s.showAll} onClick={() => choose(FILTER_OF[group])}>
                  Show all {all.length}
                </button>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
