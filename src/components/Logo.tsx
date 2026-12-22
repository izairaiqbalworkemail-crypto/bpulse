/**
 * The Breakthrough Pulse mark: a lowercase b whose bowl is a play button,
 * followed by a cursor block, on the studio's blue tile.
 *
 * The tile carries its own colours so the mark reads on light and dark
 * grounds alike. The brand kit is rendered from the same drawing by
 * scripts/render-identity.mjs into public/bpulse-brand/identity.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7.5" fill="#3B2BFF" />
      <g transform="translate(16 16) scale(.0448) translate(-150 35)">
        <g fill="none" stroke="#fff" strokeWidth="60" strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 -230V160" />
          <path d="M0 -60L190 50L0 160Z" />
        </g>
        <rect x="254" y="130" width="76" height="60" rx="8" fill="#C8FF3D" />
      </g>
    </svg>
  );
}
