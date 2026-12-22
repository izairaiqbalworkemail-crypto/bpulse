import { useId, type ReactNode } from "react";

/**
 * Offer artwork. One original composition per offering, all in one language:
 * a flat colour field, two or three solid bodies, hairlines of one weight,
 * and a single hot shape that carries the idea.
 *
 * They are drawings of the problem being solved, not pictures of a product:
 *   the fifth that is missing, a weight held level, a model seated in the
 *   product, the wrong answers only a lens can see, what sits under the
 *   line, and one whole picture handed to three people.
 *
 * Drawn on a 480 square and sliced to fit, so the same drawing serves the
 * tall panel in the header, the wide band on a phone and a small tile.
 */

const r2 = (n: number) => Math.round(n * 100) / 100;
const rad = (deg: number) => (deg * Math.PI) / 180;
const at = (cx: number, cy: number, radius: number, deg: number) =>
  [r2(cx + Math.cos(rad(deg)) * radius), r2(cy + Math.sin(rad(deg)) * radius)] as const;

function sector(cx: number, cy: number, radius: number, from: number, to: number) {
  const [x1, y1] = at(cx, cy, radius, from);
  const [x2, y2] = at(cx, cy, radius, to);
  const large = to - from > 180 ? 1 : 0;
  return `M${cx} ${cy} L${x1} ${y1} A${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`;
}

/** Four fifths of a whole, and the fifth on its way in. */
function LastFifth() {
  const cx = 232;
  const cy = 252;
  const [dx, dy] = at(0, 0, 44, -48);
  return (
    <>
      <circle cx={cx} cy={cy} r="178" className="bpm-art-line" />
      {[0, 1, 2, 3, 4].map((k) => {
        const [x1, y1] = at(cx, cy, 168, -84 + k * 72);
        const [x2, y2] = at(cx, cy, 188, -84 + k * 72);
        return <path key={k} d={`M${x1} ${y1} L${x2} ${y2}`} className="bpm-art-line" />;
      })}
      <path d={sector(cx, cy, 148, -12, 276)} className="bpm-art-a" />
      <g className="bpm-art-move" style={{ ["--bpm-dx" as string]: `${r2(dx * 0.9)}px`, ["--bpm-dy" as string]: `${r2(dy * 0.9)}px` }}>
        <path d={sector(cx + dx, cy + dy, 148, -84, -12)} className="bpm-art-hot" />
      </g>
      <circle cx={cx} cy={cy} r="7" className="bpm-art-g" />
    </>
  );
}

/** A weight that stays where it is put. */
function HeldLevel() {
  const cx = 240;
  const cy = 206;
  return (
    <>
      <path d={`M${cx - 190} ${cy} A190 190 0 0 0 ${cx + 190} ${cy} Z`} className="bpm-art-a" />
      <path
        d={`M${cx - 190} ${cy} A190 190 0 0 1 ${cx + 190} ${cy}`}
        className="bpm-art-line bpm-art-dash"
      />
      {[150, 112, 74].map((radius) => (
        <path
          key={radius}
          d={`M${cx - radius} ${cy} A${radius} ${radius} 0 0 0 ${cx + radius} ${cy}`}
          className="bpm-art-line"
        />
      ))}
      <path d={`M0 ${cy} H480`} className="bpm-art-line" />
      <g className="bpm-art-move" style={{ ["--bpm-dx" as string]: "0px", ["--bpm-dy" as string]: "-26px" }}>
        <circle cx={cx} cy={cy + 74 - 46} r="46" className="bpm-art-hot" />
      </g>
    </>
  );
}

/** Off the ruled page, seated in the product. */
function Seated() {
  return (
    <>
      <g transform="rotate(-9 160 226)">
        <rect x="62" y="84" width="204" height="284" rx="14" className="bpm-art-b" />
        {[128, 156, 184, 276, 304, 332].map((y) => (
          <path key={y} d={`M88 ${y} H240`} className="bpm-art-rule" />
        ))}
        <circle cx="150" cy="230" r="32" className="bpm-art-line bpm-art-dash bpm-art-on-b" />
      </g>
      <rect x="184" y="190" width="212" height="212" rx="32" className="bpm-art-a" />
      <circle cx="290" cy="296" r="77" className="bpm-art-line" />
      <g className="bpm-art-move" style={{ ["--bpm-dx" as string]: "-30px", ["--bpm-dy" as string]: "-18px" }}>
        <circle cx="290" cy="296" r="55" className="bpm-art-hot" />
      </g>
    </>
  );
}

/** Every answer looks the same until something reads it. */
function Lens({ id }: { id: string }) {
  const cells = [96, 144, 192, 240, 288, 336, 384];
  const wrong = new Set(["240-192", "336-240", "192-288", "288-336"]);
  return (
    <>
      <defs>
        <clipPath id={id}>
          <circle cx="264" cy="264" r="112" />
        </clipPath>
      </defs>
      {cells.map((y) =>
        cells.map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="8" className="bpm-art-a" />),
      )}
      <circle cx="264" cy="264" r="112" className="bpm-art-b" />
      <g clipPath={`url(#${id})`}>
        {cells.map((y) =>
          cells.map((x) =>
            wrong.has(`${x}-${y}`) ? (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="15" className="bpm-art-hot" />
            ) : (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="8" className="bpm-art-a" />
            ),
          ),
        )}
      </g>
      <circle cx="264" cy="264" r="112" className="bpm-art-line" />
      <circle cx="264" cy="264" r="132" className="bpm-art-line bpm-art-dash" />
    </>
  );
}

/** What stands, and what is written underneath it. */
function Underneath() {
  const courses = [
    { y: 222, w: 150 },
    { y: 266, w: 216 },
    { y: 310, w: 282 },
    { y: 354, w: 348 },
  ];
  return (
    <>
      <path d="M186 212 V112 A54 54 0 0 1 294 112 V212 Z" className="bpm-art-hot" />
      <path d="M214 212 V122 A26 26 0 0 1 266 122 V212 Z" className="bpm-art-g" />
      <path d="M0 212 H480" className="bpm-art-line" />
      {courses.map(({ y, w }, i) => (
        <g key={y}>
          <rect x={240 - w / 2} y={y} width={w} height="36" rx="7" className="bpm-art-a" />
          <path
            d={`M${240 - w / 2 + 20} ${y + 18} H${240 + w / 2 - 20}`}
            className="bpm-art-script"
            strokeDasharray={["46 10 20 10 64 10", "30 10 70 10 24 10", "58 10 18 10 40 10", "22 10 52 10 76 10"][i]}
          />
        </g>
      ))}
    </>
  );
}

/** One whole picture, and the same picture in three more hands. */
function Handed() {
  const cx = 176;
  const cy = 244;
  const big = 122;
  const small = 48;
  return (
    <>
      <circle cx={cx} cy={cy} r={big + small * 2 + 14} className="bpm-art-line bpm-art-dash" />
      <circle cx={cx} cy={cy} r={big} className="bpm-art-a" />
      {[92, 62, 32].map((radius) => (
        <circle key={radius} cx={cx} cy={cy} r={radius} className="bpm-art-line bpm-art-on-a" />
      ))}
      {[-44, 0, 44].map((deg) => {
        const [x, y] = at(cx, cy, big + small, deg);
        return (
          <g key={deg}>
            <circle cx={x} cy={y} r={small} className="bpm-art-b" />
            {[36, 24, 12].map((radius) => (
              <circle key={radius} cx={x} cy={y} r={radius} className="bpm-art-line bpm-art-on-b" />
            ))}
          </g>
        );
      })}
    </>
  );
}

const works: Record<string, { tone: string; draw: (id: string) => ReactNode }> = {
  "ship-the-last-twenty": { tone: "mist", draw: () => <LastFifth /> },
  "hold-production": { tone: "ink", draw: () => <HeldLevel /> },
  "model-in-the-product": { tone: "blue", draw: () => <Seated /> },
  "prove-the-model": { tone: "mint", draw: (id) => <Lens id={id} /> },
  "compliance-grade": { tone: "blush", draw: () => <Underneath /> },
  "keep-the-capability": { tone: "coral", draw: () => <Handed /> },
};

export function MissionArt({ slug, className }: { slug: string; className?: string }) {
  const id = `bpm${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const work = works[slug];
  if (!work) return null;
  return (
    <span className={["bpm-art", `bpm-art-${work.tone}`, className ?? ""].filter(Boolean).join(" ")}>
      <svg viewBox="0 0 480 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        {work.draw(id)}
      </svg>
    </span>
  );
}
