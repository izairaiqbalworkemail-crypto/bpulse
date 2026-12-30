const paths = {
  menu: "M4 5h16M4 12h16M4 19h16",
  home: "M3 10 12 3l9 7v10h-6v-7H9v7H3Z",
  globe: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 0q-9 10 0 20 9-10 0-20ZM2 12h20",
  search: "M10 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14Zm5 12 6 6",
  pull: "M5 3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5Zm0 13a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5Zm0-8v8m14 0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5Zm0 0V9q0-4-4-4h-4m3-3-3 3 3 3",
  issue: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm0 9a1 1 0 1 0 .1 0Z",
  inbox: "M2 14 6 4h12l4 10v6H2Zm0 0h6l2 3h4l2-3h6",
  repo: "M5 19V5a2 2 0 0 1 2-2h12v17h-3M5 19a3 3 0 0 1 3-3h11M9 6v.2M9 9v.2M9 12v.2M9 19v3l2-1 2 1v-3",
  chat: "M4 3h16v13H10l-5 5v-5H4z",
  shell: "m4 5 7 7-7 7m9 0h7",
  run: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm-2 6v8l6-4Z",
  file: "M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h5",
  branch: "M6 3v12m0 6a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 3a3 3 0 1 0 0 6 3 3 0 1 0 0-6ZM18 9q0 9-9 9",
  check: "m5 12 4 4L19 6",
  shield: "M12 2 3.5 5v6q0 7 8.5 11 8.5-4 8.5-11V5zM8 12l3 3 5-6",
  layers: "m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  speed: "M3 18a10 10 0 1 1 18 0H3ZM12 15l5-6M11 15h2",
  tests: "M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2l-6-10V3M8 14h8",
  deploy: "M12 16V3m-6 6 6-6 6 6M4 15v5h16v-5",
  maintain: "m6 8-4 4 4 4m12-8 4 4-4 4M14 4l-4 16",
  drag: "M9 7l-5 5 5 5m6-10 5 5-5 5",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  open: "M5 19 19 5M6 5h13v13",
  back: "M20 12H4m6-6-6 6 6 6",
  play: "M7 4v16l13-8Z",
  pause: "M8 5v14m8-14v14",
  warning: "M12 6v8m0 4v.2",
  plus: "M5 12h14M12 5v14",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
};

export type IconName = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
