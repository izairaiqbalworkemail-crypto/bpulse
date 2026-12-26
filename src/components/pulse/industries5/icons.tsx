import type { ReactNode } from "react";

/**
 * One line icon per field, drawn on a 24 grid with a 1.5 stroke and round
 * joins so the set reads as one family at 18 to 28 pixels.
 */
const paths: Record<string, ReactNode> = {
  fintech: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M3 10h18M7 14.5h4" />
    </>
  ),
  healthcare: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  commerce: (
    <>
      <path d="M5 8.5h14l-1 11.5H6L5 8.5Z" />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
    </>
  ),
  compliance: (
    <>
      <path d="M12 3.5 19 6v5.5c0 4.2-2.8 7.6-7 9-4.2-1.4-7-4.8-7-9V6l7-2.5Z" />
      <path d="m9 12 2.2 2.2L15.2 10" />
    </>
  ),
  publishing: (
    <>
      <path d="M6.5 3.5h8L19 8v12.5H6.5v-17Z" />
      <path d="M14 3.5V8.5h5M9.5 12.5h6M9.5 16h4" />
    </>
  ),
  software: (
    <>
      <path d="m8 7.5-4.5 4.5L8 16.5M16 7.5l4.5 4.5L16 16.5M13.5 5l-3 14" />
    </>
  ),
};

export function FieldIcon({ id, className }: { id: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[id] ?? <circle cx="12" cy="12" r="8" />}
    </svg>
  );
}

export const Arrow = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 16 16"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);
