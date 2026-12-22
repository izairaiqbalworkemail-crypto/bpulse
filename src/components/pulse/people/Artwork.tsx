import type { Specialist } from "@/content/types";

/**
 * Each person carries one accent from the palette and one abstract figure.
 * Both are decided by their id alone, so a profile looks the same wherever
 * it is shown and never changes between visits.
 */
export type Accent = "blue" | "mint" | "coral" | "mist" | "graphite";

const accents: Accent[] = ["coral", "blue", "mint", "mist", "graphite"];

function seedOf(id: string) {
  let h = 3;
  for (const char of id) h = (h * 13 + char.charCodeAt(0)) >>> 0;
  return h;
}

export function accentOf(person: Specialist): Accent {
  return accents[seedOf(person.id) % accents.length];
}

function motifOf(person: Specialist) {
  return Math.floor(seedOf(person.id) / 7) % 5;
}

/** Circles around one centre, and one body on them. */
function Rings() {
  return (
    <>
      <circle cx="96" cy="330" r="170" className="bpp-art-1" />
      {[44, 88, 132, 176].map((r) => (
        <circle key={r} cx="340" cy="180" r={r} className="bpp-art-s" />
      ))}
      <circle cx="340" cy="180" r="16" className="bpp-art-3" />
      <circle cx="428" cy="180" r="13" className="bpp-art-hot" />
      <circle cx="246.7" cy="86.7" r="8" className="bpp-art-3" />
    </>
  );
}

/** A field of points with a few cells filled in. */
function Field() {
  const dots = [];
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 12; x++) {
      dots.push(<circle key={`${x}-${y}`} cx={20 + x * 40} cy={20 + y * 40} r="3" className="bpp-art-2" />);
    }
  }
  return (
    <>
      {dots}
      <rect x="208" y="148" width="64" height="64" rx="16" className="bpp-art-3" />
      <rect x="288" y="148" width="64" height="64" rx="16" className="bpp-art-hot" />
      <rect x="368" y="148" width="64" height="64" rx="16" className="bpp-art-1" />
      <rect x="128" y="148" width="64" height="64" rx="16" className="bpp-art-1" />
      <rect x="288" y="68" width="64" height="64" rx="16" className="bpp-art-1" />
      <rect x="208" y="228" width="64" height="64" rx="16" className="bpp-art-2" />
      <rect x="368" y="228" width="64" height="64" rx="16" className="bpp-art-1" />
    </>
  );
}

/** Bars of different lengths, stacked. */
function Bars() {
  const rows = [
    [200, 220, "1"],
    [120, 300, "2"],
    [260, 180, "1"],
    [150, 190, "3"],
    [60, 300, "1"],
    [230, 130, "hot"],
    [140, 120, "2"],
    [300, 150, "1"],
    [90, 260, "2"],
  ] as const;
  return (
    <>
      {rows.map(([x, w, tone], i) => (
        <rect key={i} x={x} y={6 + i * 40} width={w} height="28" rx="14" className={`bpp-art-${tone}`} />
      ))}
    </>
  );
}

/** Half discs along one line, turned up and down. */
function Halves() {
  const up = (cx: number, r: number) => `M${cx - r} 180 A${r} ${r} 0 0 1 ${cx + r} 180 Z`;
  const down = (cx: number, r: number) => `M${cx - r} 180 A${r} ${r} 0 0 0 ${cx + r} 180 Z`;
  return (
    <>
      <path d={up(110, 110)} className="bpp-art-1" />
      <path d={down(190, 80)} className="bpp-art-2" />
      <path d={up(300, 90)} className="bpp-art-3" />
      <path d={down(380, 100)} className="bpp-art-1" />
      <path d={up(420, 48)} className="bpp-art-hot" />
      <path d="M0 180 H480" className="bpp-art-s" />
    </>
  );
}

/** Quarter discs in a grid, each turned a different way. */
function Quarters() {
  const size = 120;
  const tones = ["1", "3", "2", "1", "2", "1", "hot", "3", "3", "2", "1", "2"];
  const cells = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const i = row * 4 + col;
      const x = col * size;
      const y = row * size;
      const turn = (i * 3 + row) % 4;
      const d = [
        `M${x} ${y} H${x + size} A${size} ${size} 0 0 1 ${x} ${y + size} Z`,
        `M${x + size} ${y} V${y + size} A${size} ${size} 0 0 1 ${x} ${y} Z`,
        `M${x + size} ${y + size} H${x} A${size} ${size} 0 0 1 ${x + size} ${y} Z`,
        `M${x} ${y + size} V${y} A${size} ${size} 0 0 1 ${x + size} ${y + size} Z`,
      ][turn];
      cells.push(<path key={i} d={d} className={`bpp-art-${tones[i]}`} />);
    }
  }
  return <>{cells}</>;
}

const motifs = [Rings, Field, Bars, Halves, Quarters];

/**
 * The figure, drawn to fill whatever frame it is given. The frame sets the
 * colours through its accent class.
 */
export function Artwork({
  person,
  className,
  band = false,
}: {
  person: Specialist;
  className?: string;
  /** A wide strip: only the middle row of the figure is drawn. */
  band?: boolean;
}) {
  const Motif = motifs[motifOf(person)];
  return (
    <svg
      viewBox={band ? "0 120 480 120" : "0 0 480 360"}
      preserveAspectRatio="xMidYMid slice"
      className={className ? `bpp-art ${className}` : "bpp-art"}
      aria-hidden="true"
      focusable="false"
    >
      <Motif />
    </svg>
  );
}
