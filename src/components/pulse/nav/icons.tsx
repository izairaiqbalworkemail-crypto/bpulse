const base = {
  viewBox: "0 0 20 20",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

export const SearchIcon = ({ className }: { className?: string }) => (
  <svg {...base} className={className}>
    <circle cx="9" cy="9" r="5.5" />
    <path d="M13.2 13.2 17 17" />
  </svg>
);

export const ChevronIcon = ({ className }: { className?: string }) => (
  <svg {...base} viewBox="0 0 12 12" className={className}>
    <path d="M2.5 4.5 6 8l3.5-3.5" />
  </svg>
);

export const ArrowIcon = ({ className }: { className?: string }) => (
  <svg {...base} className={className}>
    <path d="M4 10h12M11 5l5 5-5 5" />
  </svg>
);

/** Up and to the right: "open this". */
export const OpenIcon = ({ className }: { className?: string }) => (
  <svg {...base} viewBox="0 0 16 16" className={className}>
    <path d="M4 12 12 4M5.5 4H12v6.5" />
  </svg>
);

export const CloseIcon = ({ className }: { className?: string }) => (
  <svg {...base} className={className}>
    <path d="m5 5 10 10M15 5 5 15" />
  </svg>
);
