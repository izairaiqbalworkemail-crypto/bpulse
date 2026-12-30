const paths = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  compare: "M3 4h7v16H3zM14 4h7v16h-7zM3 9h7m4 0h7",
  right: "M4 12h16m-7-7 7 7-7 7",
  left: "M20 12H4m7-7-7 7 7 7",
  out: "M5 19 19 5M6 5h13v13",
  close: "M5 5l14 14M5 19 19 5",
  expand: "M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6",
  screen: "M4 3h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM12 17v4m-5 0h10",
  people: "M3 20v-2q0-5 6-5t6 5v2M9 10a4 4 0 1 1 0-8 4 4 0 1 1 0 8M16 3q6 3 0 7m1 4q4 1 4 6",
  tag: "M3 3h9l10 10-9 9L3 12ZM8 7a1 1 0 1 1 0 2 1 1 0 1 1 0-2",
  check: "M4 13l5 5L20 6",
  code: "M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20m0-16v6l4 2",
  spark: "M10 5Q9 13 2 14q7 1 8 8 1-7 8-8-7-1-8-9ZM19 2v6m-3-3h6",
  calendar: "M3 6h18v15H3zM7 3v6m10-6v6M3 12h18m-13 4 2 2 4-4",
  play: "M8 5v14l11-7Z",
  mail: "M2 5h20v14H2ZM2 6l10 8L22 6",
  layers: "m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5",
  search: "M10 18a8 8 0 1 0 0-16 8 8 0 1 0 0 16Zm6-2 6 7",
  edit: "m16 4 4 4M3 21l5-1L22 6l-4-4L4 16Z",
  target: "M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20Zm0-5a5 5 0 1 0 0-10 5 5 0 1 0 0 10Zm0-5h.1",
  book: "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
  chart: "M4 3v18h17M8 15l4-5 3 2 6-7",
  shield: "M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6",
};

export type SymbolName = keyof typeof paths;
export function SymbolIcon({ name }: { name: SymbolName }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
