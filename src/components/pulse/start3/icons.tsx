/** Small coded icons for the choice tiles. One 24px grid, one stroke. */

const paths: Record<string, string> = {
  /* goals */
  "new-product": "M12 3v18M3 12h18M5.5 5.5l2.5 2.5m8 8 2.5 2.5M5.5 18.5 8 16M16 8l2.5-2.5",
  "ship-stuck": "M5 19 19 5M8 5h11v11",
  "integrate-ai":
    "M8 3v3M16 3v3M8 18v3M16 18v3M3 8h3M3 16h3M18 8h3M18 16h3M6 6h12v12H6zM10 10h4v4h-4z",
  "prove-model": "M4 19V10m5 9V5m5 14v-6m5 6V8",
  "hold-production": "M2 12h5l3-8 4 16 3-8h5",
  "security-review": "M12 2 4 6v6q0 6 8 10 8-4 8-10V6zM9 12l2 2 4-4",
  /* stages */
  idea: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z",
  prototype: "M12 3 4 7.5v9L12 21l8-4.500v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  unshipped: "M6 3v12M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 9c0 5-12 2-12 6",
  shipped: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.500l3 3 5-6",
  /* timing */
  "This month": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3",
  "This quarter": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h8M8 17h5",
  Exploring: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.500 8.500l-2 5-5 2 2-5z",
  "I do not know yet": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 .9-1 1.700M12 16.500v.5",
  /* budget: a rising bar per band */
  "budget-0": "M5 19v-4",
  "budget-1": "M5 19v-4M10 19v-8",
  "budget-2": "M5 19v-4M10 19v-8M15 19v-11",
  "budget-3": "M5 19v-4M10 19v-8M15 19v-11M20 19V4",
  "budget-4": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 .9-1 1.700M12 16.500v.5",
  /* condition groups */
  Shipping: "M5 19 19 5M8 5h11v11",
  Production: "M2 12h5l3-8 4 16 3-8h5",
  Intelligence: "M6 6h12v12H6zM10 10h4v4h-4zM9 3v3M15 3v3M9 18v3M15 18v3",
  Ownership: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6",
  /* utility */
  download: "M12 4v11M7 11l5 5 5-5M5 20h14",
  call: "M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  doc: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5",
  check: "M5 12.500l4.500 4.500L19 7.500",
  back: "M19 12H5M11 6l-6 6 6 6",
};

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const d = paths[name];
  if (!d) return null;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}
