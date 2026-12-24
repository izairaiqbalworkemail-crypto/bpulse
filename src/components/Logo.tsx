import {
  MARK_BOWL,
  MARK_DOT,
  MARK_DOT_CIRCLE,
  MARK_STEM,
  MARK_TILE,
} from "@/lib/mark";

/**
 * The Breakthrough Pulse mark: a lowercase b whose bowl is a crescent, with an
 * orange dot in the counter, on the studio's blue tile.
 *
 * The tile carries its own colours so the mark reads on light and dark
 * grounds alike. The brand kit is rendered from the same drawing by
 * scripts/render-identity.mjs into public/bpulse-brand/identity.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7.5" fill={MARK_TILE} />
      <rect {...MARK_STEM} fill="#fff" />
      <path d={MARK_BOWL} fill="#fff" />
      <circle {...MARK_DOT_CIRCLE} fill={MARK_DOT} />
    </svg>
  );
}