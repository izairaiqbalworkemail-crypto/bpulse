import s from "./p3.module.css";

/**
 * Four small scenes drawn in code, one per thing every price includes.
 * Each moves a little (transform and opacity only) and rests complete when
 * motion is reduced. They are decoration; the words beside them carry the
 * meaning.
 */

export type SceneId = "scope" | "person" | "progress" | "rights";

const frame = {
  viewBox: "0 0 120 96",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
  className: s.scene,
} as const;

export function Scene({ id }: Readonly<{ id: SceneId }>) {
  switch (id) {
    // A written scope, and the lock that closes on it.
    case "scope":
      return (
        <svg {...frame}>
          <rect x="22" y="8" width="56" height="78" rx="10" fill="#fff" stroke="none" />
          <path d="M34 28h32M34 42h32M34 56h18" opacity="0.5" />
          <g className={s.aShackle}>
            <path d="M72 62v-8a11 11 0 0 1 22 0v8" />
          </g>
          <rect x="64" y="60" width="38" height="30" rx="8" fill="currentColor" stroke="none" />
          <circle cx="83" cy="75" r="4" fill="#fff" stroke="none" />
        </svg>
      );
    // One person, with a credential that can be checked.
    case "person":
      return (
        <svg {...frame}>
          <circle cx="54" cy="34" r="18" fill="#fff" stroke="none" />
          <path d="M22 90a32 32 0 0 1 64 0Z" fill="#fff" stroke="none" />
          <g className={s.aBadge}>
            <circle cx="86" cy="26" r="15" fill="currentColor" stroke="none" />
            <path d="m79 26 5 5 9-10" stroke="#fff" />
          </g>
        </svg>
      );
    // Progress, read from the repository week by week.
    case "progress":
      return (
        <svg {...frame}>
          <rect x="14" y="10" width="92" height="78" rx="12" fill="#fff" stroke="none" />
          <g stroke="none" fill="currentColor">
            <rect className={s.aBar} x="28" y="54" width="13" height="22" rx="4" opacity="0.45" />
            <rect className={s.aBar} x="46" y="42" width="13" height="34" rx="4" opacity="0.65" />
            <rect className={s.aBar} x="64" y="32" width="13" height="44" rx="4" opacity="0.85" />
            <rect className={s.aBar} x="82" y="22" width="13" height="54" rx="4" />
          </g>
        </svg>
      );
    // The key, handed over.
    case "rights":
      return (
        <svg {...frame}>
          <rect x="62" y="14" width="46" height="68" rx="12" fill="#fff" stroke="none" />
          <circle cx="85" cy="48" r="7" opacity="0.5" />
          <g className={s.aKey}>
            <circle cx="26" cy="48" r="13" fill="currentColor" stroke="none" />
            <circle cx="26" cy="48" r="4" fill="#fff" stroke="none" />
            <path d="M39 48h30M58 48v9M66 48v6" />
          </g>
        </svg>
      );
  }
}
