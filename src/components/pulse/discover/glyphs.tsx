import type { CSSProperties, ReactNode } from "react";
import type { TechnologyGroup } from "@/content/knowledge";
import s from "./d.module.css";

/** The layers of the stack, top to bottom, as they are drawn and listed. */
export const layerOrder: TechnologyGroup[] = [
  "AI",
  "Frontend",
  "Backend",
  "Mobile",
  "Data",
  "Cloud",
  "DevOps",
  "Other",
];

export const layerName: Record<TechnologyGroup, string> = {
  AI: "AI",
  Frontend: "Frontend",
  Backend: "Backend",
  Mobile: "Mobile",
  Data: "Data",
  Cloud: "Cloud",
  DevOps: "DevOps",
  Other: "Tooling",
};

/** Top, left and right faces of each layer's plate. */
const faces: Record<TechnologyGroup, [string, string, string]> = {
  AI: ["#ff6547", "#e04e33", "#c4432b"],
  Frontend: ["#3545ee", "#2632c9", "#1f29a8"],
  Backend: ["#ffffff", "#dfe4fb", "#cbd2f5"],
  Mobile: ["#d9f7e8", "#b2e8cd", "#98dabb"],
  Data: ["#2a2e45", "#171923", "#0e0f16"],
  Cloud: ["#e3e8ff", "#c9d1fb", "#b5bff5"],
  DevOps: ["#ffe4dd", "#f8cdc2", "#eebbae"],
  Other: ["#eef1f8", "#dde2ee", "#cdd3e2"],
};

export const layerColor = (group: TechnologyGroup) => faces[group][0];

/** Plate colours for a detail hero: ground, drawing and accent. */
export const plateTone: Record<TechnologyGroup, CSSProperties> = {
  AI: { "--plate": "#ff6547", "--plate-ink": "#fff", "--plate-hot": "#171923" },
  Frontend: { "--plate": "#3545ee", "--plate-ink": "#fff", "--plate-hot": "#ff6547" },
  Backend: { "--plate": "#e3e8ff", "--plate-ink": "#171923", "--plate-hot": "#3545ee" },
  Mobile: { "--plate": "#d9f7e8", "--plate-ink": "#171923", "--plate-hot": "#0c6b43" },
  Data: { "--plate": "#171923", "--plate-ink": "#fff", "--plate-hot": "#ff6547" },
  Cloud: { "--plate": "#e3e8ff", "--plate-ink": "#2632c9", "--plate-hot": "#ff6547" },
  DevOps: { "--plate": "#ffe4dd", "--plate-ink": "#171923", "--plate-hot": "#ff6547" },
  Other: { "--plate": "#eef1f8", "--plate-ink": "#171923", "--plate-hot": "#3545ee" },
} as Record<TechnologyGroup, CSSProperties>;

function plate(cx: number, cy: number, w: number, h: number, t: number) {
  return {
    top: `M${cx} ${cy - h}l${w} ${h}-${w} ${h}-${w}-${h}z`,
    left: `M${cx - w} ${cy}l${w} ${h}v${t}l-${w}-${h}z`,
    right: `M${cx + w} ${cy}l-${w} ${h}v${t}l${w}-${h}z`,
  };
}

function Plate({
  group,
  cx,
  cy,
  w,
  h,
  t,
}: {
  group: TechnologyGroup;
  cx: number;
  cy: number;
  w: number;
  h: number;
  t: number;
}) {
  const d = plate(cx, cy, w, h, t);
  const [top, left, right] = faces[group];
  return (
    <>
      <path d={d.left} fill={left} />
      <path d={d.right} fill={right} />
      <path d={d.top} fill={top} stroke="rgba(23,25,35,.08)" strokeWidth="1" />
    </>
  );
}

/** One small plate in a layer's colour: the key between diagram and rows. */
export function Swatch({ group }: { group: TechnologyGroup }) {
  return (
    <svg className={s.swatch} viewBox="0 0 54 38" aria-hidden="true">
      <Plate group={group} cx={27} cy={14} w={26} h={13} t={9} />
    </svg>
  );
}

/** The stack as seven plates, AI on top. Decorative; the rows carry the data. */
export function IsoStack({ groups }: { groups: TechnologyGroup[] }) {
  const step = 372 / Math.max(groups.length - 1, 1);
  const at = (i: number) => 100 + i * step;
  return (
    <div className={s.iso} aria-hidden="true">
      <svg viewBox="0 0 520 580">
        <ellipse cx="260" cy="520" rx="210" ry="52" fill="#e3e8ff" />
        {groups
          .map((group, i) => ({ group, i }))
          .reverse()
          .map(({ group, i }) => (
            <g key={group} style={{ "--i": i } as CSSProperties}>
              <Plate group={group} cx={260} cy={at(i)} w={172} h={86} t={20} />
            </g>
          ))}
      </svg>
      {groups.map((group, i) => (
        <span
          key={group}
          className={s.isoTag}
          data-side={i % 2 ? "r" : "l"}
          style={
            {
              top: `${((at(i) + 10) / 580) * 100}%`,
              "--dot": faces[group][0],
            } as CSSProperties
          }
        >
          {layerName[group]}
        </span>
      ))}
    </div>
  );
}

const Svg = ({ className, children }: { className?: string; children: ReactNode }) => (
  <svg
    className={className ? `${s.glyph} ${className}` : s.glyph}
    viewBox="0 0 48 48"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const layerGlyph: Record<TechnologyGroup, ReactNode> = {
  AI: (
    <>
      <path d="M24 24 10 10M24 24l14-14M24 24 10 38M24 24l14 14" />
      <circle cx="10" cy="10" r="4" />
      <circle cx="38" cy="10" r="4" />
      <circle cx="10" cy="38" r="4" />
      <circle cx="38" cy="38" r="4" />
      <circle cx="24" cy="24" r="6" data-hot="fill" />
    </>
  ),
  Frontend: (
    <>
      <rect x="5" y="8" width="38" height="32" rx="5" />
      <path d="M5 17h38M27 24h10M27 31h7" />
      <rect x="11" y="23" width="10" height="11" rx="2" data-hot="fill" />
    </>
  ),
  Backend: (
    <>
      <rect x="7" y="6" width="34" height="10" rx="3" />
      <rect x="7" y="19" width="34" height="10" rx="3" />
      <rect x="7" y="32" width="34" height="10" rx="3" />
      <path d="M22 11h13M22 37h13" />
      <circle cx="13.5" cy="24" r="2.6" data-hot="fill" />
    </>
  ),
  Mobile: (
    <>
      <rect x="13" y="4" width="22" height="40" rx="6" />
      <path d="M21 38h6" />
      <rect x="18" y="12" width="12" height="12" rx="3" data-hot="fill" />
    </>
  ),
  Data: (
    <>
      <ellipse cx="24" cy="11" rx="15" ry="6" />
      <path d="M9 11v26c0 3.3 6.7 6 15 6s15-2.7 15-6V11" />
      <path d="M9 24c0 3.3 6.7 6 15 6s15-2.7 15-6" data-hot="" />
    </>
  ),
  Cloud: (
    <>
      <path d="M14 38a9 9 0 0 1-1.2-17.9A11.5 11.5 0 0 1 35 17.6 10.3 10.3 0 0 1 35.5 38Z" />
      <path d="M24 33V24m-4 4 4-4 4 4" data-hot="" />
    </>
  ),
  DevOps: (
    <>
      <path d="M24 24c-3.2-5.3-6.3-8.5-10.500-8.500a8.500 8.500 0 0 0 0 17c4.200 0 7.300-3.200 10.500-8.500s6.300-8.500 10.500-8.500a8.500 8.500 0 0 1 0 17c-4.200 0-7.300-3.200-10.500-8.500Z" />
      <circle cx="13.5" cy="24" r="3" data-hot="fill" />
    </>
  ),
  Other: (
    <>
      <path d="M24 4.500 40.900 14.250v19.500L24 43.500 7.100 33.750v-19.500Z" />
      <circle cx="24" cy="24" r="6" data-hot="fill" />
    </>
  ),
};

export function LayerGlyph({
  group,
  className,
}: {
  group: TechnologyGroup;
  className?: string;
}) {
  return <Svg className={className}>{layerGlyph[group]}</Svg>;
}

const fieldGlyph: Record<string, ReactNode> = {
  fintech: (
    <>
      <rect x="5" y="10" width="38" height="28" rx="5" />
      <path d="M5 19h38" />
      <rect x="11" y="26" width="11" height="6" rx="2" data-hot="fill" />
    </>
  ),
  healthcare: (
    <>
      <rect x="6" y="6" width="36" height="36" rx="10" />
      <path d="M24 15v18M15 24h18" data-hot="" />
    </>
  ),
  commerce: (
    <>
      <path d="M9 16h30l-2.600 26H11.600Z" />
      <path d="M17 21v-7a7 7 0 0 1 14 0v7" />
      <circle cx="24" cy="31" r="3.4" data-hot="fill" />
    </>
  ),
  compliance: (
    <>
      <path d="M24 4.500 39 10.500V22c0 10-6.300 17.300-15 21.500C15.300 39.300 9 32 9 22V10.500Z" />
      <path d="m17 23.500 5 5 9.500-10.500" data-hot="" />
    </>
  ),
  publishing: (
    <>
      <path d="M15 42h20a4 4 0 0 0 4-4V14" />
      <rect x="8" y="5" width="25" height="32" rx="4" />
      <path d="M14 13h13M14 20h13" />
      <path d="M14 27h8" data-hot="" />
    </>
  ),
  software: (
    <>
      <path d="M16 14 6 24l10 10M32 14l10 10-10 10" />
      <path d="M27.500 9 20.500 39" data-hot="" />
    </>
  ),
};

export function FieldGlyph({ id, className }: { id: string; className?: string }) {
  return <Svg className={className}>{fieldGlyph[id] ?? layerGlyph.Other}</Svg>;
}

const pointArt: ReactNode[] = [
  <>
    <rect x="5" y="5" width="38" height="38" rx="8" />
    <rect x="15" y="15" width="18" height="18" rx="5" data-hot="fill" />
  </>,
  <>
    <path d="M10 37 24 11l14 26Z" />
    <circle cx="10" cy="37" r="4" fill="currentColor" />
    <circle cx="38" cy="37" r="4" fill="currentColor" />
    <circle cx="24" cy="11" r="6" data-hot="fill" />
  </>,
  <>
    <circle cx="24" cy="24" r="18" />
    <path d="M24 6a18 18 0 0 1 0 36Z" data-hot="fill" />
  </>,
];

/** A small geometric figure for the nth point. Decorative. */
export function PointArt({ n, className }: { n: number; className?: string }) {
  return <Svg className={className}>{pointArt[n % pointArt.length]}</Svg>;
}
