import type { CSSProperties } from "react";
import { Glyph, Icon } from "@/components/pulse/pricing2/art";
import s from "./e2.module.css";

/**
 * Figures drawn in code for the engagement pages. Every one is decoration:
 * hidden from assistive technology, with the words beside it carrying the
 * meaning. Colours come from the tone of the block each figure sits in
 * (--art, --chip, --bg), so one drawing works on any ground.
 */

const i = (n: number) => ({ "--i": n }) as CSSProperties;
const round = { strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** The credit line, for tickets whose ground is too light for the default. */
export function Credit({ children }: Readonly<{ children: string }>) {
  return <p className={s.credit}>{children}</p>;
}

/* The Read: a few sentences go in, a written page comes back. */
export function NoteToLetter() {
  return (
    <div className={s.heroArt} aria-hidden="true">
      <svg viewBox="0 0 320 112" fill="none">
        <rect x="2" y="30" width="100" height="52" rx="16" fill="var(--chip)" />
        <path d="M18 82v14l16-14Z" fill="var(--chip)" />
        <path d="M20 50h62M20 64h36" stroke="var(--art)" strokeWidth="6" {...round} />
        {[0, 1, 2].map((n) => (
          <circle key={n} className={s.artDot} style={i(n)} cx="116" cy="56" r="5" fill="var(--art)" />
        ))}
        <rect x="208" y="2" width="108" height="108" rx="16" fill="var(--art)" />
        <g stroke="var(--bg)" strokeWidth="6" {...round}>
          <path className={s.artLine} style={i(0)} d="M226 26h44" strokeWidth="8" />
          <path className={s.artLine} style={i(1)} d="M226 48h72" opacity="0.6" />
          <path className={s.artLine} style={i(2)} d="M226 62h72" opacity="0.6" />
          <path className={s.artLine} style={i(3)} d="M226 76h56" opacity="0.6" />
        </g>
        <circle className={s.artPop} style={i(5)} cx="292" cy="90" r="9" fill="var(--bp-coral)" />
      </svg>
      <p className={s.artCap}>
        <span>Your note</span>
        <span>Our written reply</span>
      </p>
    </div>
  );
}

/* The Session: the time, block by block, ending in a written scope. */
export function SessionStrip({ blocks = 6 }: Readonly<{ blocks?: number }>) {
  return (
    <div className={s.heroArt} aria-hidden="true">
      <svg viewBox="0 0 320 96" fill="none">
        {Array.from({ length: blocks }, (_, n) => (
          <rect
            key={n}
            className={s.artPop}
            style={i(n)}
            x={2 + n * 36}
            y={44 - n * 4}
            width="30"
            height={36 + n * 4}
            rx="9"
            fill="var(--art)"
            opacity={0.35 + n * 0.13}
          />
        ))}
        <g className={s.artPop} style={i(blocks + 1)}>
          <rect x="236" y="4" width="80" height="88" rx="14" fill="var(--chip)" />
          <path d="M252 28h36M252 44h48M252 58h48M252 72h28" stroke="var(--art)" strokeWidth="6" {...round} />
        </g>
      </svg>
      <p className={s.artCap}>
        <span>The conversation</span>
        <span>The scope</span>
      </p>
    </div>
  );
}

/* The First Slice: the whole product faint, one part of it real. */
export function SliceRow() {
  return (
    <div className={s.heroArt} aria-hidden="true">
      <svg viewBox="0 0 320 104" fill="none">
        {[0, 1, 2, 3, 4].map((n) =>
          n === 1 ? null : (
            <rect
              key={n}
              x={4 + n * 64}
              y="36"
              width="56"
              height="56"
              rx="14"
              stroke="var(--art)"
              strokeWidth="3"
              strokeDasharray="6 8"
              opacity="0.55"
            />
          ),
        )}
        <g className={s.artFloat}>
          <rect x="68" y="22" width="56" height="56" rx="14" fill="var(--bp-coral)" />
          <path d="m84 50 9 9 16-17" stroke="#fff" strokeWidth="6" {...round} />
        </g>
      </svg>
      <p className={s.artCap}>
        <span>One part, working</span>
        <span>The rest, later</span>
      </p>
    </div>
  );
}

/* Second Chair: two seats; the weight moves from ours to yours. */
export function Seats() {
  return (
    <div className={s.heroArt} aria-hidden="true">
      <svg viewBox="0 0 320 104" fill="none">
        <rect x="4" y="8" width="148" height="88" rx="24" stroke="var(--art)" strokeWidth="3" />
        <rect x="168" y="8" width="148" height="88" rx="24" stroke="var(--art)" strokeWidth="3" />
        <rect className={s.artSwapA} x="14" y="18" width="128" height="68" rx="16" fill="var(--art)" />
        <rect className={s.artSwapB} x="178" y="18" width="128" height="68" rx="16" fill="var(--bp-coral)" />
        <path d="M148 52h24m-8-8 8 8-8 8" stroke="var(--fg)" strokeWidth="4" {...round} />
      </svg>
      <p className={s.artCap}>
        <span>Our engineer</span>
        <span>Your team</span>
      </p>
    </div>
  );
}

/* The Session's deliverable: a written page. An illustration, not a sample. */
export function ScopeSheet() {
  return (
    <svg viewBox="0 0 360 300" fill="none" aria-hidden="true">
      <rect x="70" y="26" width="230" height="262" rx="22" fill="var(--bp-mist)" transform="rotate(5 185 157)" />
      <rect x="60" y="14" width="230" height="272" rx="22" fill="#fff" stroke="var(--bp-line)" strokeWidth="2" />
      <g stroke="var(--bp-graphite)" strokeWidth="9" {...round}>
        <path className={s.artLine} style={i(0)} d="M86 54h96" />
      </g>
      <g stroke="var(--bp-mist)" strokeWidth="8" {...round}>
        <path className={s.artLine} style={i(1)} d="M86 90h178" />
        <path className={s.artLine} style={i(2)} d="M86 110h178" />
        <path className={s.artLine} style={i(3)} d="M86 130h120" />
        <path className={s.artLine} style={i(4)} d="M86 172h178" />
        <path className={s.artLine} style={i(5)} d="M86 192h140" />
      </g>
      <g className={s.artPop} style={i(7)}>
        <rect x="86" y="224" width="178" height="40" rx="12" fill="var(--bp-blue)" />
        <path d="M102 244h30M150 244h10M178 244h40" stroke="#fff" strokeWidth="7" {...round} />
      </g>
      <g className={s.artFloat}>
        <circle cx="302" cy="50" r="34" fill="var(--bp-coral)" />
        <path d="M302 30v20l14 10" stroke="#fff" strokeWidth="6" {...round} />
      </g>
    </svg>
  );
}

/* The First Slice's deliverable: one wedge of the whole, lifted out. */
export function SliceWheel() {
  return (
    <svg viewBox="0 0 360 300" fill="none" aria-hidden="true">
      <circle cx="170" cy="160" r="118" fill="var(--bp-mist)" />
      <g stroke="#fff" strokeWidth="6">
        <path d="M170 160 52 160M170 160l-83 83M170 160v118M170 160l83 83M170 160l-83-83" />
      </g>
      <g className={s.artFloat}>
        <path d="M186 138V20a118 118 0 0 1 118 118Z" fill="var(--bp-blue)" />
        <circle cx="262" cy="62" r="26" fill="var(--bp-coral)" />
        <path d="m250 62 9 9 15-16" stroke="#fff" strokeWidth="6" {...round} />
      </g>
    </svg>
  );
}

/** One figure per published stage of a project, in the pricing page's line. */
export type StageArtId =
  | "read"
  | "session"
  | "discovery"
  | "nda"
  | "scope"
  | "build"
  | "handover"
  | "standing";

export function StageArt({ id, className }: Readonly<{ id: StageArtId; className?: string }>) {
  switch (id) {
    case "read":
      return <Glyph id="read" className={className} />;
    case "session":
      return <Glyph id="session" className={className} />;
    case "discovery":
      return <Glyph id="check" className={className} />;
    case "standing":
      return <Glyph id="standing" className={className} />;
    case "nda":
      // A page, signed.
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          {...round}
          className={className}
          aria-hidden="true"
          focusable="false"
        >
          <rect x="8" y="5" width="32" height="38" rx="7" />
          <path d="M16 16h16" opacity="0.4" />
          <path d="M15 33c3-8 5-8 6-3s3 4 5-1 3-2 7 2" />
        </svg>
      );
    case "scope":
      return (
        <span className={className} style={{ display: "block" }}>
          <Icon id="scope" />
        </span>
      );
    case "build":
      return (
        <span className={className} style={{ display: "block" }}>
          <Icon id="progress" />
        </span>
      );
    case "handover":
      return (
        <span className={className} style={{ display: "block" }}>
          <Icon id="rights" />
        </span>
      );
  }
}

export function Tick() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="m4 10.500 4 4 8-9" />
    </svg>
  );
}

export function Cross() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="m5 5 10 10M15 5 5 15" />
    </svg>
  );
}

export function Envelope() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}
