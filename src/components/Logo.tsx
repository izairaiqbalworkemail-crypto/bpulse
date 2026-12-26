import {
  MARK_DOT,
  MARK_DOT_CIRCLE,
  MARK_INK,
  MARK_PATH,
  MARK_TILE,
  MARK_VIEWBOX,
} from "@/lib/mark";

/**
 * The Breakthrough Pulse mark: a white stem and crescent with a coral dot,
 * on the studio blue tile. The tile carries its own colour so the mark reads
 * on light and dark grounds alike. The brand kit is rendered from the same
 * drawing by scripts/render-identity.mjs into public/bpulse-brand/identity.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox={MARK_VIEWBOX} className={className} aria-hidden="true" focusable="false">
      <rect width="500" height="500" fill={MARK_TILE} />
      <path d={MARK_PATH} fill={MARK_INK} />
      <circle {...MARK_DOT_CIRCLE} fill={MARK_DOT} />
    </svg>
  );
}
