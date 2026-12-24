/**
 * Figures drawn in code. One small mark per engagement, and one per thing
 * every price includes. They are decoration: each is hidden from assistive
 * technology and the words beside it carry the meaning.
 */

export type GlyphId = "read" | "session" | "check" | "slice" | "close" | "standing";

const frame = {
  viewBox: "0 0 48 48",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

export function Glyph({ id, className }: Readonly<{ id: GlyphId; className?: string }>) {
  switch (id) {
    // A written page.
    case "read":
      return (
        <svg {...frame} className={className}>
          <rect x="9" y="5" width="30" height="38" rx="7" />
          <path d="M17 17h14M17 24h14M17 31h8" />
        </svg>
      );
    // Ninety minutes on a clock face.
    case "session":
      return (
        <svg {...frame} className={className}>
          <circle cx="24" cy="24" r="18" />
          <path d="M24 13v11l8 6" />
        </svg>
      );
    // Three verdicts, one chosen.
    case "check":
      return (
        <svg {...frame} className={className}>
          <path d="M7 12h34M7 36h34" opacity="0.4" />
          <path d="M7 24h34" />
          <circle cx="29" cy="24" r="5.5" fill="currentColor" stroke="none" />
        </svg>
      );
    // One slice of the whole.
    case "slice":
      return (
        <svg {...frame} className={className}>
          <circle cx="24" cy="24" r="18" opacity="0.4" />
          <path d="M24 24V6a18 18 0 0 1 18 18Z" fill="currentColor" />
        </svg>
      );
    // The whole thing, finished.
    case "close":
      return (
        <svg {...frame} className={className}>
          <circle cx="24" cy="24" r="18" fill="currentColor" />
          <path d="m15.5 24.500 6 6 11.500-12.500" stroke="var(--bg, #fff)" />
        </svg>
      );
    // Two seats, side by side.
    case "standing":
      return (
        <svg {...frame} className={className}>
          <circle cx="17" cy="24" r="12" />
          <circle cx="31" cy="24" r="12" fill="currentColor" fillOpacity="0.28" />
        </svg>
      );
  }
}

export type IconId = "scope" | "person" | "progress" | "rights";

export function Icon({ id }: Readonly<{ id: IconId }>) {
  switch (id) {
    case "scope":
      return (
        <svg {...frame}>
          <rect x="8" y="5" width="26" height="36" rx="6" />
          <path d="M15 15h12M15 22h8" />
          <rect x="24" y="29" width="17" height="13" rx="4" fill="currentColor" />
          <path d="M28 29v-3a4.500 4.500 0 0 1 9 0v3" />
        </svg>
      );
    case "person":
      return (
        <svg {...frame}>
          <circle cx="24" cy="16" r="8" />
          <path d="M8 42a16 16 0 0 1 32 0" />
          <circle cx="37" cy="12" r="5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "progress":
      return (
        <svg {...frame}>
          <path d="M8 38V10M8 38h32" opacity="0.4" />
          <path d="m14 31 8-9 7 5 10-13" />
          <circle cx="39" cy="14" r="4" fill="currentColor" stroke="none" />
        </svg>
      );
    case "rights":
      return (
        <svg {...frame}>
          <circle cx="16" cy="24" r="9" />
          <path d="M25 24h17M35 24v8M41 24v5" />
          <circle cx="16" cy="24" r="3" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}
