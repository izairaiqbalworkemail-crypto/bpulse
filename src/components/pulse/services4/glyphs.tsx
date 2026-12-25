import s from "./s4.module.css";

/**
 * One small coded glyph per service line. Drawn in the current colour, moved
 * with transform and opacity only, and still when motion is reduced.
 */
const glyphs: Record<string, React.ReactNode> = {
  /* A model's spark, with two smaller ones answering it. */
  "ai-applications": (
    <>
      <path
        className={s.gSpark}
        fill="currentColor"
        d="M30 8c2 13 8 19 21 22-13 3-19 9-21 22-2-13-8-19-21-22 13-3 19-9 21-22Z"
      />
      <path className={s.gTwinkleA} fill="currentColor" d="M51 6c1 4 3 6 7 7-4 1-6 3-7 7-1-4-3-6-7-7 4-1 6-3 7-7Z" />
      <path className={s.gTwinkleB} fill="currentColor" d="M50 44c1 3 2 5 6 6-4 1-5 3-6 6-1-3-2-5-6-6 4-1 5-3 6-6Z" />
    </>
  ),
  /* Three narrow jobs on a loop, and the work moving between them. */
  "ai-automation": (
    <>
      <circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="3 7" strokeLinecap="round" opacity=".55" />
      <rect x="25" y="4" width="14" height="14" rx="4.5" fill="currentColor" />
      <rect x="6.5" y="36" width="14" height="14" rx="4.5" fill="currentColor" />
      <rect x="43.5" y="36" width="14" height="14" rx="4.5" fill="currentColor" />
      <g className={s.gOrbit}>
        <circle cx="32" cy="32" r="21" fill="none" />
        <circle cx="50.2" cy="21.5" r="4" fill="currentColor" />
      </g>
    </>
  ),
  /* A browser window that assembles its page. */
  "web-applications": (
    <>
      <rect x="6" y="10" width="52" height="44" rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M6 22h52" stroke="currentColor" strokeWidth="3" />
      <circle cx="14" cy="16" r="1.8" fill="currentColor" />
      <circle cx="20.5" cy="16" r="1.8" fill="currentColor" />
      <rect className={s.gBlockA} x="13" y="29" width="16" height="18" rx="3.5" fill="currentColor" />
      <rect className={s.gBlockB} x="34" y="29" width="17" height="5" rx="2.5" fill="currentColor" />
      <rect className={s.gBlockC} x="34" y="38" width="11" height="5" rx="2.5" fill="currentColor" />
    </>
  ),
  /* A phone, and a screen arriving on it. */
  "mobile-applications": (
    <>
      <rect x="17" y="5" width="30" height="54" rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M28 12h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <g className={s.gCard}>
        <rect x="23" y="24" width="18" height="12" rx="3.5" fill="currentColor" />
        <rect x="23" y="40" width="18" height="4.5" rx="2.25" fill="currentColor" opacity=".55" />
        <rect x="23" y="48" width="11" height="4.5" rx="2.25" fill="currentColor" opacity=".55" />
      </g>
    </>
  ),
  /* Tenants as layers that stay apart. */
  "saas-platforms": (
    <>
      <path className={s.gLayerC} d="M32 34 56 45 32 56 8 45Z" fill="currentColor" opacity=".35" />
      <path className={s.gLayerB} d="M32 21 56 32 32 43 8 32Z" fill="currentColor" opacity=".62" />
      <path className={s.gLayerA} d="M32 8 56 19 32 30 8 19Z" fill="currentColor" />
    </>
  ),
  /* One slice of the whole, shipped first. */
  "mvp-first-release": (
    <>
      <circle cx="30" cy="34" r="21" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="4 6.5" strokeLinecap="round" opacity=".55" />
      <path className={s.gSlice} d="M30 34V13a21 21 0 0 1 21 21Z" fill="currentColor" />
    </>
  ),
  /* A read of the code, line by line. */
  "rescue-audit": (
    <>
      <path d="M8 16h30M8 28h44M8 40h22M8 52h36" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" opacity=".4" />
      <g className={s.gLens}>
        <circle cx="26" cy="30" r="12" fill="var(--glass, transparent)" stroke="currentColor" strokeWidth="3.5" />
        <path d="m35 39 9 9" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
      </g>
    </>
  ),
};

export function Glyph({ id, className }: { id: string; className?: string }) {
  return (
    <svg
      className={className ? `${s.glyph} ${className}` : s.glyph}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      {glyphs[id] ?? glyphs["web-applications"]}
    </svg>
  );
}
