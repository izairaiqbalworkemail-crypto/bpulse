import type { ReactNode } from "react";
import type { Lot } from "@/content/types";

/**
 * Project covers. One original drawing per product, in place of a screenshot.
 *
 * Each drawing is a diagram of what the product *is*, reduced to a figure:
 * a hospital's AI staff as bodies in orbit, a verification as a print being
 * scanned, a marketplace as two sides being matched. They are drawings of an
 * idea, not pictures of an interface, and they claim nothing.
 */

const TAU = Math.PI * 2;
const r2 = (n: number) => Math.round(n * 100) / 100;
const polar = (cx: number, cy: number, radius: number, angle: number) =>
  [r2(cx + Math.cos(angle) * radius), r2(cy + Math.sin(angle) * radius)] as const;

function arc(cx: number, cy: number, radius: number, from: number, to: number) {
  const [x1, y1] = polar(cx, cy, radius, from);
  const [x2, y2] = polar(cx, cy, radius, to);
  const large = Math.abs(to - from) > Math.PI ? 1 : 0;
  return `M${x1} ${y1} A${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
}

/** Bodies in orbit around one centre. */
function Orbits() {
  const rings = [46, 92, 138, 184];
  const bodies = [1, 2, 3, 3];
  return (
    <>
      {rings.map((radius, i) => (
        <g key={radius} className={`bp-art-spin bp-art-spin-${i % 2 ? "b" : "a"}`}>
          <circle cx="200" cy="200" r={radius} className="bp-art-line" />
          {Array.from({ length: bodies[i] }, (_, k) => {
            const [x, y] = polar(200, 200, radius, (k / bodies[i]) * TAU + i * 0.9);
            return (
              <circle
                key={k}
                cx={x}
                cy={y}
                r={i === 1 && k === 0 ? 11 : 6.5}
                className={i === 1 && k === 0 ? "bp-art-hot" : "bp-art-dot"}
              />
            );
          })}
        </g>
      ))}
      <circle cx="200" cy="200" r="15" className="bp-art-fill" />
    </>
  );
}

/** A print, read by a line that passes over it. */
function Scan() {
  const ridges = Array.from({ length: 10 }, (_, i) => {
    const radius = 22 + i * 17;
    const open = 0.5 + ((i * 37) % 11) / 16;
    const turn = ((i * 53) % 17) / 9;
    return arc(200, 215, radius, turn + open, turn + TAU - open * 0.4);
  });
  return (
    <>
      {ridges.map((d, i) => (
        <path key={i} d={d} className="bp-art-line" />
      ))}
      <path d="M40 80V40H80M320 40H360V80M360 340V380H320M80 380H40V340" className="bp-art-bold" />
      <line x1="24" x2="376" y1="210" y2="210" className="bp-art-hot-line bp-art-sweep" />
    </>
  );
}

/** Two sides, and the lines that pair them. */
function Match() {
  const pairs = [2, 0, 4, 1, 5, 3];
  const y = (i: number) => 60 + i * 60;
  return (
    <>
      {pairs.map((to, from) => (
        <path
          key={from}
          d={`M72 ${y(from)} C200 ${y(from)} 200 ${y(to)} 328 ${y(to)}`}
          className={from === 1 ? "bp-art-hot-line" : "bp-art-line"}
        />
      ))}
      {pairs.map((_, i) => (
        <g key={i}>
          <circle cx="72" cy={y(i)} r="9" className="bp-art-fill" />
          <rect x="319" y={y(i) - 9} width="18" height="18" className="bp-art-fill" />
        </g>
      ))}
    </>
  );
}

/** Points in a sky, joined into a figure. */
function Constellation() {
  const stars: [number, number, number][] = [
    [58, 92, 4], [128, 54, 7], [196, 118, 4], [262, 70, 5], [338, 128, 8],
    [300, 214, 4], [222, 248, 9], [132, 214, 5], [78, 300, 6], [176, 346, 4],
    [286, 330, 6], [352, 286, 3],
  ];
  const figure = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 6, 10, 11];
  const d = figure.map((s, i) => `${i ? "L" : "M"}${stars[s][0]} ${stars[s][1]}`).join(" ");
  return (
    <>
      <path d={d} className="bp-art-line" />
      {stars.map(([x, yy, size], i) => (
        <circle
          key={i}
          cx={x}
          cy={yy}
          r={size}
          className={i === 6 ? "bp-art-hot bp-art-blink" : "bp-art-fill"}
        />
      ))}
    </>
  );
}

/** A garment, and a pattern laid over it. */
function Garment() {
  const tee =
    "M140 60 L60 100 L88 168 L124 152 V360 H276 V152 L312 168 L340 100 L260 60 C250 92 150 92 140 60 Z";
  return (
    <>
      <defs>
        <clipPath id="bp-art-tee">
          <path d={tee} />
        </clipPath>
      </defs>
      <g clipPath="url(#bp-art-tee)">
        {Array.from({ length: 22 }, (_, i) => (
          <line
            key={i}
            x1={-40 + i * 24}
            y1="40"
            x2={-200 + i * 24}
            y2="380"
            className={i === 12 ? "bp-art-hot-line" : "bp-art-line"}
          />
        ))}
      </g>
      <path d={tee} className="bp-art-bold" />
    </>
  );
}

/** Steps, climbed. */
function Steps() {
  const d = Array.from({ length: 6 }, (_, i) => `H${52 + (i + 1) * 50} V${350 - (i + 1) * 50}`).join(" ");
  return (
    <>
      <path d={`M52 350 ${d}`} className="bp-art-bold" />
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1={77 + i * 50} x2={77 + i * 50} y1="372" y2={372 - (i + 1) * 4} className="bp-art-line" />
      ))}
      <line x1="40" x2="372" y1="372" y2="372" className="bp-art-line" />
      <circle cx="352" cy="50" r="12" className="bp-art-hot" />
    </>
  );
}

/** A line let through a row of gates. */
function Gates() {
  const gaps = [150, 250, 190, 120, 230, 205];
  return (
    <>
      {gaps.map((gap, i) => {
        const x = 62 + i * 55;
        return (
          <g key={i}>
            <line x1={x} x2={x} y1="36" y2={gap - 26} className="bp-art-bold" />
            <line x1={x} x2={x} y1={gap + 26} y2="384" className="bp-art-bold" />
          </g>
        );
      })}
      <path
        d={`M10 ${gaps[0]} ${gaps.map((gap, i) => `L${62 + i * 55} ${gap}`).join(" ")} L392 ${gaps[5]}`}
        className="bp-art-hot-line"
      />
    </>
  );
}

/** Every leaf, followed back to its source. */
function Chain() {
  const leaves = [50, 110, 170, 230, 290, 350];
  const mids = [110, 200, 290];
  return (
    <>
      {mids.map((x) => (
        <path key={x} d={`M200 60 C200 130 ${x} 110 ${x} 190`} className={x === 290 ? "bp-art-hot-line" : "bp-art-line"} />
      ))}
      {leaves.map((x, i) => {
        const mid = mids[Math.floor(i / 2)];
        return (
          <path
            key={x}
            d={`M${mid} 190 C${mid} 260 ${x} 250 ${x} 330`}
            className={i === 4 ? "bp-art-hot-line" : "bp-art-line"}
          />
        );
      })}
      <circle cx="200" cy="60" r="14" className="bp-art-fill" />
      {mids.map((x) => (
        <circle key={x} cx={x} cy="190" r="8" className="bp-art-fill" />
      ))}
      {leaves.map((x, i) => (
        <rect key={x} x={x - 8} y="330" width="16" height="16" className={i === 4 ? "bp-art-hot" : "bp-art-fill"} />
      ))}
    </>
  );
}

/** A course, counted out. */
function Capsules() {
  return (
    <>
      {Array.from({ length: 20 }, (_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const taken = [0, 1, 2, 3, 4, 5, 6, 9].includes(i);
        return (
          <rect
            key={i}
            x={46 + col * 82}
            y={44 + row * 68}
            width="62"
            height="30"
            rx="15"
            className={i === 9 ? "bp-art-hot" : taken ? "bp-art-fill" : "bp-art-line"}
          />
        );
      })}
    </>
  );
}

const art: Record<string, { figure: () => ReactNode; tone: "ink" | "pulse" | "paper" | "deep" | "mist" }> = {
  sully: { figure: Orbits, tone: "pulse" },
  deepidv: { figure: Scan, tone: "ink" },
  myusta: { figure: Match, tone: "deep" },
  "mythos-archive": { figure: Constellation, tone: "mist" },
  wearmeout: { figure: Garment, tone: "paper" },
  sba504: { figure: Steps, tone: "mist" },
  clearance: { figure: Gates, tone: "ink" },
  evidero: { figure: Chain, tone: "paper" },
  fullscript: { figure: Capsules, tone: "deep" },
};

export function Poster({
  lot,
  n,
  className,
}: {
  lot: Lot;
  /** The number printed in the corner. */
  n?: string;
  className?: string;
}) {
  const entry = art[lot.slug] ?? art.sully;
  const Figure = entry.figure;
  return (
    <div className={`bp-poster bp-poster-${entry.tone}${className ? ` ${className}` : ""}`}>
      <p className="bp-poster-top">
        <span>{n ?? ""}</span>
        <span>{lot.title}</span>
      </p>
      <svg viewBox="0 0 400 420" className="bp-poster-art" aria-hidden="true" focusable="false">
        <Figure />
      </svg>
      <p className="bp-poster-name">{lot.client}</p>
    </div>
  );
}
