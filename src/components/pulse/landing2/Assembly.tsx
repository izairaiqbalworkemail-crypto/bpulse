import type { CSSProperties } from "react";
import type { Journey } from "./journeys";
import s from "./Assembly.module.css";

/*
 * The hero graphic: a brief becoming a shipped product, drawn as an isometric
 * model. Geometry is computed here so the drawing is server-rendered and the
 * same on every visit; all movement is CSS on transform and opacity.
 */

const U = 44;
const CX = 320;
const CY = 262;
type P = [number, number];
const pt = (x: number, y: number, z = 0): P => [
  CX + (x - y) * U * 0.866,
  CY + (x + y) * U * 0.5 - z * U,
];
const poly = (...points: P[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

const tones = {
  blue: ["#5A68F6", "#3545EE", "#2632C9"],
  graphite: ["#3A3F57", "#222536", "#171923"],
  white: ["#FFFFFF", "#EEF1F8", "#DDE2F0"],
  coral: ["#FF8D76", "#FF6547", "#E24C2E"],
  mist: ["#F3F5FF", "#E3E8FF", "#CBD3FF"],
  mint: ["#E9FBF2", "#D9F7E8", "#B4EBCF"],
  plate: ["#FFFFFF", "#E3E8FF", "#CBD3FF"],
} as const;
type Tone = keyof typeof tones;

type BoxProps = {
  x: number;
  y: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  tone: Tone;
};
function Box({ x, y, z = 0, w, d, h, tone }: BoxProps) {
  const [top, left, right] = tones[tone];
  const edge = tone === "white" || tone === "plate" || tone === "mist" ? "#CBD3FF" : "none";
  return (
    <g stroke={edge} strokeWidth={edge === "none" ? 0 : 1} strokeLinejoin="round">
      <polygon
        fill={left}
        points={poly(pt(x, y + d, z + h), pt(x + w, y + d, z + h), pt(x + w, y + d, z), pt(x, y + d, z))}
      />
      <polygon
        fill={right}
        points={poly(pt(x + w, y, z + h), pt(x + w, y + d, z + h), pt(x + w, y + d, z), pt(x + w, y, z))}
      />
      <polygon
        fill={top}
        points={poly(pt(x, y, z + h), pt(x + w, y, z + h), pt(x + w, y + d, z + h), pt(x, y + d, z + h))}
      />
    </g>
  );
}

/** A band across the left-front face of a box, for window-like detail. */
function Band({ x0, x1, y, z0, z1, fill }: { x0: number; x1: number; y: number; z0: number; z1: number; fill: string }) {
  return (
    <polygon fill={fill} points={poly(pt(x0, y, z1), pt(x1, y, z1), pt(x1, y, z0), pt(x0, y, z0))} />
  );
}

const blocks: (BoxProps & { id: string })[] = [
  { id: "tower", x: 1, y: 1, w: 2, d: 2, h: 3.4, tone: "blue" },
  { id: "hall", x: 3.3, y: 1, w: 1.9, d: 2, h: 1.5, tone: "graphite" },
  { id: "cap", x: 3.7, y: 1.5, z: 1.5, w: 1.1, d: 1.1, h: 0.8, tone: "mint" },
  { id: "deck", x: 1, y: 3.3, w: 2, d: 1.9, h: 1.1, tone: "white" },
  { id: "key", x: 3.5, y: 3.5, w: 1.5, d: 1.5, h: 0.8, tone: "coral" },
];

const at = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

function Footprint({ b, tone = "blue" }: { b: BoxProps; tone?: "blue" | "coral" }) {
  return (
    <polygon
      points={poly(pt(b.x, b.y), pt(b.x + b.w, b.y), pt(b.x + b.w, b.y + b.d), pt(b.x, b.y + b.d))}
      fill={tone === "blue" ? "#E3E8FF" : "#FFE4DD"}
      fillOpacity="0.7"
      stroke={tone === "blue" ? "#3545EE" : "#FF6547"}
      strokeWidth="1.5"
      strokeDasharray="5 5"
    />
  );
}

function Tower() {
  const b = blocks[0];
  return (
    <>
      <Box {...b} />
      {[2.7, 2.1, 1.5, 0.9].map((z) => (
        <Band key={z} x0={1.35} x1={2.65} y={3} z0={z} z1={z + 0.22} fill="rgba(255,255,255,0.2)" />
      ))}
      <polygon
        fill="rgba(255,255,255,0.14)"
        points={poly(pt(3, 1.5, 3), pt(3, 1.8, 3), pt(3, 1.8, 0.5), pt(3, 1.5, 0.5))}
      />
    </>
  );
}

function Block({ id }: { id: string }) {
  const b = blocks.find((item) => item.id === id)!;
  if (id === "tower") return <Tower />;
  return <Box {...b} />;
}

const gridLines = Array.from({ length: 7 }, (_, i) => i);

export function Assembly({ journey }: { journey: Journey }) {
  const v = journey.id;
  const isNew = v === "new-product";
  const key = blocks[4];
  const core = pt(4.25, 4.25, 1.75);
  const badge = pt(2, 2, 3.4);
  // When each chip arrives, by journey.
  const chipAt = isNew ? [0.35, 1.25, 2.1, 3.5] : [0.35, 1.0, 1.9, 3.2];

  return (
    <div className={s.stage} data-journey={v} aria-hidden="true">
      {/* Backdrop: flat brand shapes, furthest from the viewer. */}
      <svg className={`${s.layer} ${s.back}`} viewBox="0 0 640 640">
        <g className={s.fade} style={at(0)}>
          <circle cx="352" cy="318" r="286" fill="#E3E8FF" />
          <path d="M352 32a286 286 0 0 1 286 286" fill="none" stroke="#3545EE" strokeWidth="30" strokeLinecap="round" className={s.arc} />
          <circle cx="92" cy="508" r="44" fill="#D9F7E8" />
          <circle cx="566" cy="560" r="16" fill="#FF6547" />
          <g fill="#171923" fillOpacity="0.22">
            {Array.from({ length: 30 }, (_, i) => (
              <circle key={i} cx={520 + (i % 6) * 18} cy={40 + Math.floor(i / 6) * 18} r="1.8" />
            ))}
          </g>
        </g>
        <ellipse className={s.fade} style={at(0.5)} cx="320" cy="566" rx="246" ry="30" fill="#3545EE" fillOpacity="0.14" />
      </svg>

      {/* The model. */}
      <svg className={`${s.layer} ${s.model}`} viewBox="0 0 640 640">
        <g className={s.float}>
          <g className={s.rise} style={at(isNew ? 0.6 : 0.15)}>
            <Box x={-0.4} y={-0.4} z={-0.32} w={6.8} d={6.8} h={0.32} tone="plate" />
            <g stroke="#E1E5F0" strokeWidth="1">
              {gridLines.map((i) => (
                <g key={i}>
                  <line x1={pt(i, 0)[0]} y1={pt(i, 0)[1]} x2={pt(i, 6)[0]} y2={pt(i, 6)[1]} />
                  <line x1={pt(0, i)[0]} y1={pt(0, i)[1]} x2={pt(6, i)[0]} y2={pt(6, i)[1]} />
                </g>
              ))}
            </g>
          </g>

          {/* The written scope: each part outlined on the plan before it is built. */}
          {blocks
            .filter((b) => !b.z)
            .map((b, i) => (
              <g key={b.id} className={s.fade} style={at(isNew ? 1.15 + i * 0.12 : 0.3)}>
                <Footprint b={b} tone={v === "existing" && b.id === "key" ? "coral" : "blue"} />
              </g>
            ))}

          {/* The build. */}
          {(["tower", "hall", "cap", "deck"] as const).map((id, i) => (
            <g key={id} className={isNew ? s.drop : s.fade} style={at(isNew ? 1.95 + i * 0.24 : 0.35 + i * 0.08)}>
              <Block id={id} />
            </g>
          ))}

          {v === "ai" ? (
            <g className={s.fade} style={at(0.7)}>
              <Box {...key} tone="mist" />
              <ellipse cx={core[0]} cy={core[1] + 14} rx="66" ry="38" fill="none" stroke="#3545EE" strokeWidth="1.5" strokeDasharray="2 6" />
              <g transform={`translate(${core[0]} ${core[1] + 14}) scale(1 0.577)`}>
                <g className={s.orbit}>
                  <circle cx="66" cy="0" r="8" fill="#FF6547" />
                  <circle cx="-33" cy="57" r="8" fill="#3545EE" />
                  <circle cx="-33" cy="-57" r="8" fill="#0C6B43" />
                </g>
              </g>
              <g className={s.pulse}>
                <circle cx={core[0]} cy={core[1] - 6} r="21" fill="#3545EE" />
                <circle cx={core[0] - 6} cy={core[1] - 12} r="6" fill="#fff" fillOpacity="0.85" />
              </g>
            </g>
          ) : (
            <g className={isNew ? s.drop : s.settle} style={at(isNew ? 2.95 : 1.7)}>
              <Box {...key} />
              {v === "existing" && (
                <g className={s.fade} style={at(2.9)}>
                  <Box {...key} tone="blue" />
                </g>
              )}
            </g>
          )}

          {/* Shipped. */}
          <g className={s.fade} style={at(isNew ? 3.4 : 3.1)}>
            <line x1={badge[0]} y1={badge[1] - 6} x2={badge[0]} y2={badge[1] - 46} stroke="#0C6B43" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
          </g>
        </g>
      </svg>

      {/* Nearest the viewer: the brief, what moves through it, the result. */}
      <svg className={`${s.layer} ${s.front}`} viewBox="0 0 640 640">
        <g className={s.floatSlow}>
          <g className={s.drop} style={at(0.2)}>
            <g transform="translate(58 96) rotate(-9)">
              <rect x="7" y="9" width="148" height="176" rx="16" fill="#171923" fillOpacity="0.1" />
              <rect width="148" height="176" rx="16" fill="#fff" stroke="#CBD3FF" />
              {v === "existing" ? (
                <g>
                  <rect x="18" y="24" width="52" height="9" rx="4.5" fill="#3545EE" />
                  <rect x="30" y="46" width="88" height="9" rx="4.5" fill="#171923" fillOpacity="0.16" />
                  <rect x="30" y="68" width="64" height="9" rx="4.5" fill="#FF6547" />
                  <rect x="42" y="90" width="78" height="9" rx="4.5" fill="#171923" fillOpacity="0.16" />
                  <rect x="30" y="112" width="46" height="9" rx="4.5" fill="#171923" fillOpacity="0.16" />
                  <rect x="18" y="134" width="34" height="9" rx="4.5" fill="#3545EE" />
                </g>
              ) : v === "ai" ? (
                <g>
                  {[0, 1, 2, 3].map((row) =>
                    [0, 1, 2].map((col) => (
                      <rect
                        key={`${row}-${col}`}
                        x={18 + col * 39}
                        y={24 + row * 34}
                        width="32"
                        height="22"
                        rx="6"
                        fill={(row + col) % 4 === 1 ? "#3545EE" : (row * 3 + col) % 5 === 3 ? "#FF6547" : "#E3E8FF"}
                      />
                    )),
                  )}
                </g>
              ) : (
                <g>
                  <circle cx="30" cy="34" r="11" fill="#FF6547" />
                  <rect x="50" y="29" width="70" height="10" rx="5" fill="#171923" fillOpacity="0.16" />
                  <path d="M20 78c14-18 24 14 38-2s22 12 36-2 18 6 30-4" fill="none" stroke="#3545EE" strokeWidth="4" strokeLinecap="round" />
                  <rect x="20" y="108" width="108" height="9" rx="4.5" fill="#171923" fillOpacity="0.16" />
                  <rect x="20" y="130" width="80" height="9" rx="4.5" fill="#171923" fillOpacity="0.16" />
                  <rect x="20" y="152" width="48" height="9" rx="4.5" fill="#171923" fillOpacity="0.16" />
                </g>
              )}
            </g>
          </g>
        </g>

        {/* What travels from the page to the model. */}
        <g className={s.fade} style={at(0.9)}>
          {isNew && (
            <path d="M196 262c30 34 40 62 46 96" fill="none" stroke="#3545EE" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
          )}
          {v === "existing" && (
            <g className={s.scan} style={at(0.8)}>
              <circle cx="150" cy="318" r="56" fill="#3545EE" fillOpacity="0.08" stroke="#3545EE" strokeWidth="3" />
              <path d="m191 358 26 26" stroke="#3545EE" strokeWidth="6" strokeLinecap="round" />
            </g>
          )}
          {v === "ai" &&
            [0, 1, 2, 3].map((i) => (
              <g key={i} className={s.stream} style={{ "--d": `${0.9 + i * 0.6}s` } as CSSProperties}>
                <rect x="186" y="248" width="14" height="14" rx="4" fill={i % 2 ? "#FF6547" : "#3545EE"} />
              </g>
            ))}
        </g>

        <g className={s.floatBadge}>
          <g className={s.pop} style={at(isNew ? 3.5 : 3.2)}>
            <circle cx={badge[0]} cy={badge[1] - 84} r="38" fill="#D9F7E8" stroke="#0C6B43" strokeWidth="2" />
            <path
              d={`M${badge[0] - 15} ${badge[1] - 83}l10 10 20-22`}
              fill="none"
              stroke="#0C6B43"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <g stroke="#0C6B43" strokeWidth="3" strokeLinecap="round">
              <path d={`M${badge[0] + 52} ${badge[1] - 112}l12-9`} />
              <path d={`M${badge[0] + 58} ${badge[1] - 84}h15`} />
              <path d={`M${badge[0] - 52} ${badge[1] - 112}l-12-9`} />
            </g>
          </g>
        </g>
      </svg>

      {/* Four words, in order: the whole story of the graphic. */}
      <ol className={`${s.layer} ${s.chips}`}>
        {journey.chips.map((label, i) => (
          <li key={label} data-i={i} className={s.chip} style={at(chipAt[i])}>
            <i />
            {label}
          </li>
        ))}
      </ol>
    </div>
  );
}
