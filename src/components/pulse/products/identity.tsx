import type { CSSProperties } from "react";

/**
 * Product marks, drawn rather than photographed. Screenshots of the public
 * sites live in the product registry. Each product keeps its own colour.
 *
 *   Relay    — two batons and the stretch where both hands hold one.
 *   Clipdesk — one finished disc, cut into pieces that leave it.
 *   Kept     — a kept P on a deep tile.
 *   Perkly   — a P with a coral pip, on the product blue.
 */

const C = {
  ink: "#171923",
  ink2: "#222536",
  lineInk: "#32364a",
  blue: "#3545ee",
  blueDeep: "#2632c9",
  periwinkle: "#9aa4ff",
  mist: "#e3e8ff",
  mint: "#d9f7e8",
  coral: "#ff6547",
  coralSoft: "#ffe4dd",
  white: "#ffffff",
};

const n = (value: number) => Math.round(value * 100) / 100;

/** The stretch two overlapping batons share: B sits half a height below A. */
function handover(ax: number, ay: number, w: number, h: number, dx: number) {
  const r = h / 2;
  const bx = ax + dx;
  const by = ay + r;
  return `M${n(bx + r)} ${n(by)}L${n(ax + w)} ${n(by)}A${r} ${r} 0 0 1 ${n(ax + w - r)} ${n(by + r)}L${n(bx)} ${n(by + r)}A${r} ${r} 0 0 1 ${n(bx + r)} ${n(by)}Z`;
}

/** A vertical piece of a disc between x = a and x = b. */
function piece(cx: number, cy: number, r: number, a: number, b: number) {
  const half = (x: number) => Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx)));
  const ya = half(a);
  const yb = half(b);
  return `M${n(a)} ${n(cy - ya)}A${r} ${r} 0 0 1 ${n(b)} ${n(cy - yb)}L${n(b)} ${n(cy + yb)}A${r} ${r} 0 0 1 ${n(a)} ${n(cy + ya)}Z`;
}

/* ── Symbols ───────────────────────────────────────────────────── */

export function RelayMark({ tone = "ink", className }: { tone?: "ink" | "blue"; className?: string }) {
  const tile = tone === "ink" ? C.ink : C.blue;
  const first = tone === "ink" ? C.blue : C.white;
  const second = tone === "ink" ? C.white : C.ink;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <rect width="48" height="48" rx="12" fill={tile} />
      <g transform="rotate(-30 24 24)">
        <rect className="bpr-mark-a" x="5" y="14.25" width="26" height="13" rx="6.5" fill={first} />
        <rect className="bpr-mark-b" x="17" y="20.75" width="26" height="13" rx="6.5" fill={second} />
        <path className="bpr-mark-o" d={handover(5, 14.25, 26, 13, 12)} fill={C.mint} />
      </g>
    </svg>
  );
}

export function ClipdeskMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <rect width="48" height="48" rx="12" fill={C.coral} />
      <path d={piece(22, 25, 15, 7, 17)} fill={C.white} />
      <path d={piece(22, 25, 15, 17, 27)} fill={C.white} />
      <g className="bpr-mark-cut">
        <path d={piece(22, 25, 15, 27, 37)} fill={C.ink} transform="translate(4 -6)" />
      </g>
    </svg>
  );
}

export function KeptMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <rect width="48" height="48" rx="12" fill="#1b4d6e" />
      <path d="M16 12h8.5c7.2 0 12 4.2 12 10.2 0 6.1-4.8 10.3-12 10.3H22V36h-6V12Zm6 6.2v8.2h2.2c3.4 0 5.6-1.6 5.6-4.1 0-2.5-2.2-4.1-5.6-4.1H22Z" fill={C.white} />
    </svg>
  );
}

export function PerklyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <rect width="48" height="48" rx="12" fill="#2448ff" />
      <path
        d="M16 11.5h9.2c6.6 0 11 3.8 11 9.4 0 5.5-4.4 9.3-11 9.3H21.8V36.5H16V11.5Zm5.8 5.4v8.2h3.1c3.2 0 5.2-1.5 5.2-4.1s-2-4.1-5.2-4.1h-3.1Z"
        fill={C.white}
      />
      <circle cx="27.4" cy="20.9" r="3.1" fill="#ff6547" />
    </svg>
  );
}

export function ProductMark({ slug, className }: { slug: string; className?: string }) {
  if (slug === "relay") return <RelayMark className={className} />;
  if (slug === "clipdesk") return <ClipdeskMark className={className} />;
  if (slug === "kept") return <KeptMark className={className} />;
  return <PerklyMark className={className} />;
}

/* ── Relay: the hand-on ────────────────────────────────────────── */

export function RelayArt({ className }: { className?: string }) {
  const h = 156;
  const w = 480;
  const dx = 316;
  const count = 4;
  const x0 = 500 - (w + (count - 1) * dx) / 2;
  const y0 = 400 - (h + ((count - 1) * h) / 2) / 2;
  const fills = [C.ink2, C.blueDeep, C.blue, C.mist];
  const shared = [C.periwinkle, C.mint, C.white];
  const lanes = Array.from({ length: 22 }, (_, i) => y0 + (i - 9) * (h / 2));

  return (
    <svg
      viewBox="0 0 800 800"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(-30 400 400)">
        {lanes.map((y) => (
          <line key={y} x1="-400" x2="1200" y1={n(y)} y2={n(y)} stroke={C.lineInk} strokeWidth="1" />
        ))}
        {fills.map((fill, i) => (
          <g key={fill} className="bpr-baton" style={{ "--i": i } as CSSProperties}>
            <rect
              x={n(x0 + i * dx)}
              y={n(y0 + (i * h) / 2)}
              width={w}
              height={h}
              rx={h / 2}
              fill={fill}
              stroke={i === 0 ? C.lineInk : "none"}
              strokeWidth="1.5"
            />
          </g>
        ))}
        {shared.map((fill, i) => (
          <path
            key={fill}
            className="bpr-held"
            style={{ "--i": i } as CSSProperties}
            d={handover(x0 + i * dx, y0 + (i * h) / 2, w, h, dx)}
            fill={fill}
          />
        ))}
      </g>
    </svg>
  );
}

/* ── Clipdesk: the cut ─────────────────────────────────────────── */

type Cut = { width: number; height: number; cx: number; cy: number; r: number; pieces: number; spread: number };

const WIDE: Cut = { width: 1360, height: 520, cx: 300, cy: 260, r: 236, pieces: 12, spread: 2.6 };
const TALL: Cut = { width: 600, height: 560, cx: 236, cy: 280, r: 214, pieces: 9, spread: 1.5 };

const LIFT = [0, 0, 0, -14, 20, -34, 46, -62, 54, -40, 30, -18];
const TONE = [C.white, C.white, C.white, C.white, C.white, C.coralSoft, C.white, C.ink, C.white, C.coralSoft, C.ink, C.white];

function Cutting({ cut, className }: { cut: Cut; className?: string }) {
  const step = (cut.r * 2) / cut.pieces;
  // How far the k-th piece has travelled: each gap is wider than the last.
  const driftAt = (k: number) =>
    Array.from({ length: k }, (_, j) => 8 + cut.spread * Math.pow(j + 1, 1.8)).reduce((a, b) => a + b, 0);
  // The first three pieces have not been cut yet: they are drawn as one.
  const parts = Array.from({ length: cut.pieces - 2 }, (_, k) => {
    const i = k + 2;
    const a = cut.cx - cut.r + (k === 0 ? 0 : i * step);
    return {
      d: piece(cut.cx, cut.cy, cut.r, a, cut.cx - cut.r + (i + 1) * step),
      x: n(driftAt(k)),
      y: LIFT[i % LIFT.length],
      fill: TONE[i % TONE.length],
    };
  });

  return (
    <svg
      viewBox={`0 0 ${cut.width} ${cut.height}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx={cut.cx} cy={cut.cy} r={cut.r} fill="none" stroke={C.white} strokeOpacity="0.55" strokeWidth="1.5" />
      {parts.map((part, i) => (
        <g
          key={part.d}
          className="bpr-piece"
          style={{ "--x": `${part.x}px`, "--y": `${n(part.y)}px`, "--i": i } as CSSProperties}
        >
          <path d={part.d} fill={part.fill} />
        </g>
      ))}
    </svg>
  );
}

export function ClipdeskArt() {
  return (
    <>
      <Cutting cut={WIDE} className="bpr-cut-wide" />
      <Cutting cut={TALL} className="bpr-cut-tall" />
    </>
  );
}
