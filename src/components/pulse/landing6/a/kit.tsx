import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import k from "./kit.module.css";

/** Delay (seconds) and optional duration for a kit animation. */
export const at = (d: number, t?: number): CSSProperties =>
  ({ "--d": `${d}s`, ...(t ? { "--t": `${t}s` } : {}) }) as CSSProperties;

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

type Tone = "plain" | "blue" | "mint" | "coral" | "ghost" | "ghostCoral" | "ink" | "tint";
const boxClass: Record<Tone, string> = {
  plain: k.box,
  blue: k.boxBlue,
  mint: k.boxMint,
  coral: k.boxCoral,
  ghost: k.boxGhost,
  ghostCoral: k.boxGhostCoral,
  ink: k.boxInk,
  tint: k.boxTint,
};
const textClass: Partial<Record<Tone, string>> = {
  blue: k.tBlue,
  mint: k.tMint,
  coral: k.tCoral,
  ghost: k.mute,
  ghostCoral: k.tCoral,
  ink: k.tWhite,
};

/** A labelled box, centred text. */
export function Box({
  x,
  y,
  w,
  h = 28,
  label,
  tone = "plain",
  d = 0,
  r = 6,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  label?: string;
  tone?: Tone;
  d?: number;
  r?: number;
}) {
  return (
    <g className={k.pop} style={at(d)}>
      <rect className={boxClass[tone]} x={x} y={y} width={w} height={h} rx={r} />
      {label ? (
        <text className={textClass[tone]} x={x + w / 2} y={y + h / 2 + 0.5} textAnchor="middle" dominantBaseline="central">
          {label}
        </text>
      ) : null}
    </g>
  );
}

/** A stroke that draws itself. */
export function Line({ d: path, tone, at: delay = 0, t, dash, thick }: { d: string; tone?: "blue" | "coral" | "mint" | "ink"; at?: number; t?: number; dash?: boolean; thick?: boolean }) {
  if (dash) return <path className={cx(k.ln, tone && k[tone], k.dash, k.fade)} d={path} style={at(delay)} />;
  return <path className={cx(k.ln, tone && k[tone], thick && k.thick, k.draw)} d={path} pathLength={1} style={at(delay, t)} />;
}

/** Arrow head pointing right at (x, y); rotate with `turn` (degrees). */
export function Head({ x, y, tone, d = 0, turn = 0 }: { x: number; y: number; tone?: "blue" | "coral" | "mint" | "ink"; d?: number; turn?: number }) {
  return (
    <g className={k.fade} style={at(d)}>
      <path className={cx(k.ln, tone && k[tone])} d="M-4.5 -3.5L0 0l-4.5 3.5" transform={`translate(${x} ${y}) rotate(${turn})`} />
    </g>
  );
}

/** Small round status mark: tick, cross or question. */
export function Mark({ x, y, kind, d = 0, r = 7 }: { x: number; y: number; kind: "tick" | "cross" | "ask"; d?: number; r?: number }) {
  const s = r / 7;
  return (
    <g className={k.pop} style={at(d)}>
      <circle cx={x} cy={y} r={r} className={kind === "tick" ? k.fMint : k.fCoral} />
      <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        {kind === "tick" ? <path d="M-3 0.3l2 2 4-4.3" /> : null}
        {kind === "cross" ? <path d="M-2.5 -2.5l5 5M2.5 -2.5l-5 5" /> : null}
        {kind === "ask" ? <path d="M-2 -1.8c0-2.6 4-2.6 4 0 0 1.5-2 1.4-2 3M0 3.7v.1" /> : null}
      </g>
    </g>
  );
}

export function Mono({ x, y, children, anchor, d = 0, className }: { x: number; y: number; children: ReactNode; anchor?: "middle" | "end"; d?: number; className?: string }) {
  return (
    <text className={cx(k.mono, k.fade, className)} x={x} y={y} textAnchor={anchor} style={at(d)}>
      {children}
    </text>
  );
}

export function Text({ x, y, children, anchor, d = 0, className }: { x: number; y: number; children: ReactNode; anchor?: "middle" | "end"; d?: number; className?: string }) {
  return (
    <text className={cx(k.fade, className)} x={x} y={y} textAnchor={anchor} style={at(d)}>
      {children}
    </text>
  );
}

/** Skeleton text lines inside a drawn document. */
export function Bars({ x, y, widths, gap = 7, d = 0, step = 0.06 }: { x: number; y: number; widths: number[]; gap?: number; d?: number; step?: number }) {
  return (
    <>
      {widths.map((w, i) => (
        <rect key={i} className={cx(k.bar, k.fade)} x={x} y={y + i * gap} width={w} height={3} rx={1.5} style={at(d + i * step)} />
      ))}
    </>
  );
}

export function Arrow() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/** The episode's one quiet link. Its label says what the destination gives. */
export function QuietLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={k.link}>
      {children}
      <Arrow />
    </Link>
  );
}

export { k };
