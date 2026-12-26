"use client";

import Link from "next/link";
import { useState } from "react";
import type { BlueprintData } from "./geometry";
import { BrandMark } from "@/components/BrandMark";
import { brandLogo, brandMarkWide } from "@/lib/brand-marks";
import s from "./t5.module.css";

const plural = (n: number, one: string, many = one + "s") =>
  `${n} ${n === 1 ? one : many}`;

/**
 * The stack as an architecture drawing. Each technology with a page sits in
 * its layer; a line joins two that are named on the same project record.
 * Pointing at a layer, or tabbing into it, lights it and reads out its counts.
 */
export function Blueprint({ data }: { data: BlueprintData }) {
  const [active, setActive] = useState<string | null>(null);
  const lane = data.lanes.find((l) => l.id === active);
  const read = lane ?? data.whole;
  const on = (ids: string[]) =>
    (active !== null && ids.includes(active)) || undefined;

  return (
    <figure
      className={s.bp}
      data-active={active ?? undefined}
      onMouseLeave={() => setActive(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
      }}
    >
      <svg
        className={s.bpSvg}
        viewBox={`-1 -1 ${data.width + 2} ${data.height + 2}`}
        role="group"
        aria-label="The stack, drawn by layer"
      >
        {data.lanes.map((l) => (
          <rect
            key={l.id}
            className={s.plate}
            data-t5-layer={l.id}
            data-on={active === l.id || undefined}
            x={l.x}
            y={l.y}
            width={l.w}
            height={l.h}
            rx={10}
            onMouseEnter={() => setActive(l.id)}
          />
        ))}
        <g className={s.bpEdges}>
          {data.edges.map((e, i) => (
            <g key={e.d} data-on={on(e.lanes)}>
              <path d={e.d} className={s.wire} />
              <path
                d={e.d}
                pathLength={100}
                className={s.flow}
                style={{ animationDelay: `${-((i * 0.83) % 3.8)}s` }}
              />
            </g>
          ))}
        </g>
        {data.lanes.map((l) => (
          <text
            key={l.id}
            x={l.x + 16}
            y={l.y + 25}
            className={s.laneLabel}
            data-on={active === l.id || undefined}
          >
            {l.label.toUpperCase()}
          </text>
        ))}
        {data.nodes.map((n) => (
          <Link
            key={n.id}
            href={n.href}
            className={s.node}
            data-on={active === n.lane || undefined}
            onMouseEnter={() => setActive(n.lane)}
            onFocus={() => setActive(n.lane)}
          >
            <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={8} />
            {brandLogo(n.name) ? (
              <image
                href={brandLogo(n.name)!}
                x={n.x + 6}
                y={n.y + 6}
                width={brandMarkWide(n.name) ? 34 : 20}
                height={20}
              />
            ) : null}
            <text
              x={brandLogo(n.name) ? n.x + (brandMarkWide(n.name) ? 44 : 31) : n.x + n.w / 2}
              y={n.y + n.h / 2 + 4.5}
              textAnchor={brandLogo(n.name) ? "start" : "middle"}
            >
              {n.name}
            </text>
          </Link>
        ))}
        <g className={s.ports}>
          {data.edges.map((e) => (
            <g key={e.d} data-on={on(e.lanes)}>
              <circle cx={e.a[0]} cy={e.a[1]} r={2.5} />
              <circle cx={e.b[0]} cy={e.b[1]} r={2.5} />
            </g>
          ))}
        </g>
      </svg>

      {/* The same drawing for a narrow screen: one layer under another. */}
      <svg
        className={s.spine}
        viewBox="0 0 2 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M1 0V100" className={s.wire} />
        <path d="M1 0V100" pathLength={100} className={s.flow} />
      </svg>
      <ol className={s.bpList}>
        {data.lanes.map((l) => (
          <li
            key={l.id}
            data-t5-layer={l.id}
            data-on={active === l.id || undefined}
            tabIndex={0}
            onClick={() => setActive(l.id)}
            onFocus={() => setActive(l.id)}
          >
            <span className={s.bpListHead}>
              <b>{l.label}</b>
              <span>
                {plural(l.records, "record")} · {plural(l.people, "specialist")}
              </span>
            </span>
            <span className={s.bpListNodes}>
              {data.nodes.filter((n) => n.lane === l.id).map((n) => (
                <Link key={n.id} href={n.href}>
                  <BrandMark name={n.name} size={20} />
                  {n.name}
                </Link>
              ))}
            </span>
          </li>
        ))}
      </ol>

      <figcaption className={s.block} aria-live="polite">
        <span className={s.blockName}>
          <i>Layer</i>
          <b>{read.label}</b>
        </span>
        <span>
          <i>With a page</i>
          <b>{read.pages}</b>
        </span>
        <span>
          <i>Project records</i>
          <b>{read.records}</b>
        </span>
        <span>
          <i>Specialists</i>
          <b>{read.people}</b>
        </span>
      </figcaption>
    </figure>
  );
}
