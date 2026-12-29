import type { SVGProps } from "react";

/**
 * A small line icon set. One weight, one grid, no filled glyphs — the same
 * restraint the rest of the system uses. Icons are decorative by default and
 * must be paired with a label or an aria-label.
 */
const PATHS: Record<string, React.ReactNode> = {
  today: (
    <>
      <circle cx="8" cy="8" r="3.1" />
      <path d="M8 1.6v1.5M8 12.9v1.5M1.6 8h1.5M12.9 8h1.5M3.5 3.5l1 1M11.5 11.5l1 1M12.5 3.5l-1 1M4.5 11.5l-1 1" />
    </>
  ),
  inbox: (
    <>
      <path d="M1.9 8.6 3.4 3.2A1.4 1.4 0 0 1 4.7 2.2h6.6a1.4 1.4 0 0 1 1.3 1L14.1 8.6" />
      <path d="M1.9 8.6h2.9l.8 1.6h4.8l.8-1.6h2.9v3.3a1.5 1.5 0 0 1-1.5 1.5H3.4a1.5 1.5 0 0 1-1.5-1.5Z" />
    </>
  ),
  projects: (
    <>
      <path d="M2 4.4a1.4 1.4 0 0 1 1.4-1.4h2.3l1.3 1.5h5.6A1.4 1.4 0 0 1 14 5.9v6.1a1.4 1.4 0 0 1-1.4 1.4H3.4A1.4 1.4 0 0 1 2 12Z" />
    </>
  ),
  knowledge: (
    <>
      <path d="M8 3.4C6.8 2.6 5 2.2 2.8 2.2v9.6c2.2 0 4 .4 5.2 1.2 1.2-.8 3-1.2 5.2-1.2V2.2C11 2.2 9.2 2.6 8 3.4Z" />
      <path d="M8 3.4v9.6" />
    </>
  ),
  account: (
    <>
      <circle cx="8" cy="5.6" r="2.9" />
      <path d="M2.6 13.6a5.4 5.4 0 0 1 10.8 0" />
    </>
  ),
  overview: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="1.2" />
      <rect x="9" y="2" width="5" height="5" rx="1.2" />
      <rect x="2" y="9" width="5" height="5" rx="1.2" />
      <rect x="9" y="9" width="5" height="5" rx="1.2" />
    </>
  ),
  clients: (
    <>
      <circle cx="6" cy="5.4" r="2.6" />
      <path d="M1.4 13.4a4.6 4.6 0 0 1 9.2 0" />
      <path d="M11.4 3.2a2.6 2.6 0 0 1 0 4.6M12.6 13.4a4.6 4.6 0 0 0-2-3.8" />
    </>
  ),
  delivery: (
    <>
      <path d="M1.8 4.2h7.4v7.6H1.8z" />
      <path d="M9.2 6.6h2.6l2.2 2.2v3h-4.8z" />
      <circle cx="4.4" cy="12.4" r="1.3" />
      <circle cx="11.6" cy="12.4" r="1.3" />
    </>
  ),
  operations: (
    <>
      <path d="M1.6 9.2h2.6l1.6-4.6 2.4 8 1.8-5.4 1.2 2h2.8" />
    </>
  ),
  search: (
    <>
      <circle cx="7" cy="7" r="4.4" />
      <path d="m10.4 10.4 3 3" />
    </>
  ),
  plus: <path d="M8 3.2v9.6M3.2 8h9.6" />,
  close: <path d="m3.5 3.5 9 9m0-9-9 9" />,
  dots: (
    <>
      <circle cx="8" cy="3.2" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="8" cy="8" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="8" cy="12.8" r="1.35" fill="currentColor" stroke="none" />
    </>
  ),
  send: <path d="M2.4 8 13.6 2.8 10.4 13.4 7.6 9.2 2.4 8Z" />,
  check: <path d="m3.2 8.4 3.1 3.1 6.5-6.9" />,
  chevronRight: <path d="m6 3.6 4.4 4.4L6 12.4" />,
  chevronDown: <path d="m3.6 6 4.4 4.4L12.4 6" />,
  arrowRight: <path d="M3 8h9.4M8.8 4.2 12.6 8l-3.8 3.8" />,
  arrowLeft: <path d="M13 8H3.6M7.2 4.2 3.4 8l3.8 3.8" />,
  bell: (
    <>
      <path d="M8 2.2a3.7 3.7 0 0 0-3.7 3.7v2.6L2.9 10.6h10.2l-1.4-2.1V5.9A3.7 3.7 0 0 0 8 2.2Z" />
      <path d="M6.4 12.8a1.7 1.7 0 0 0 3.2 0" />
    </>
  ),
  calendar: (
    <>
      <rect x="2" y="3.4" width="12" height="10.4" rx="1.4" />
      <path d="M2 6.6h12M5.4 1.9v2.6M10.6 1.9v2.6" />
    </>
  ),
  logout: (
    <>
      <path d="M6.4 2.6H3.6a1.4 1.4 0 0 0-1.4 1.4v8a1.4 1.4 0 0 0 1.4 1.4h2.8" />
      <path d="M10.4 5.4 13 8l-2.6 2.6M6.6 8h6.2" />
    </>
  ),
  settings: (
    <>
      <circle cx="8" cy="8" r="2.2" />
      <path d="M8 1.8v1.6M8 12.6v1.6M14.2 8h-1.6M3.4 8H1.8M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1M12.4 12.4l-1.1-1.1M4.7 4.7 3.6 3.6" />
    </>
  ),
  menu: <path d="M2.4 4.4h11.2M2.4 8h11.2M2.4 11.6h11.2" />,
  external: (
    <>
      <path d="M9 2.4h4.6V7" />
      <path d="M13.6 2.4 7.4 8.6" />
      <path d="M11.4 9.4v3a1.2 1.2 0 0 1-1.2 1.2H3.6a1.2 1.2 0 0 1-1.2-1.2V5.8a1.2 1.2 0 0 1 1.2-1.2h3" />
    </>
  ),
  filter: <path d="M2 3.6h12L9.4 9.2v4l-2.8-1.4V9.2L2 3.6Z" />,
  sparkle: (
    <>
      <path d="M8 2.2 9.4 6 13.2 7.4 9.4 8.8 8 12.6 6.6 8.8 2.8 7.4 6.6 6 8 2.2Z" />
    </>
  ),
  clock: (
    <>
      <circle cx="8" cy="8" r="5.8" />
      <path d="M8 4.6V8l2.4 1.6" />
    </>
  ),
  alert: (
    <>
      <path d="M8 2.6 14 13H2L8 2.6Z" />
      <path d="M8 6.6v3M8 11.4v.4" />
    </>
  ),
  save: (
    <>
      <path d="M8 2.6v7.2M5 7l3 3 3-3" />
      <path d="M2.6 11.4v1.2a1.2 1.2 0 0 0 1.2 1.2h8.4a1.2 1.2 0 0 0 1.2-1.2v-1.2" />
    </>
  ),
  reply: (
    <>
      <path d="M6 3.4 2.4 7 6 10.6" />
      <path d="M2.4 7h7.2a3.4 3.4 0 0 1 3.4 3.4v2.2" />
    </>
  ),
  users: (
    <>
      <circle cx="8" cy="5.6" r="2.8" />
      <path d="M2.8 13.4a5.2 5.2 0 0 1 10.4 0" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 16,
  ...rest
}: { name: IconName; size?: number } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
