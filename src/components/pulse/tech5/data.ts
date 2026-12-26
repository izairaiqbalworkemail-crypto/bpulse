import { bookingUrl } from "@/content/booking";
import { technologyCopy } from "@/content/discover";
import {
  stats,
  technologies,
  technologyHref,
  type Technology,
  type TechnologyGroup,
} from "@/content/knowledge";
import { projects, type ProjectEntry } from "@/content/projects";
import { specialists } from "@/content/specialists";
import type { Specialist } from "@/content/types";

/**
 * Everything the technologies preview shows, derived from the project records
 * and each specialist's own stack. Nothing here is typed by hand.
 */

export const actions = {
  primary: { label: "Get a free project review", href: "/read" },
  secondary: {
    label: "Book a call",
    href: bookingUrl ?? "/contact?way=call",
    external: Boolean(bookingUrl),
  },
} as const;

export const STUDY_LINE =
  "Outlined bars are engineering studies: a pattern we worked through, not a delivery for the company named.";

/* ── Layers ─────────────────────────────────────────────────────────────── */

export type Layer = Exclude<TechnologyGroup, "Other">;
export const layers: Layer[] = [
  "AI",
  "Frontend",
  "Backend",
  "Mobile",
  "Data",
  "Cloud",
  "DevOps",
];

const isStudy = (project: ProjectEntry) => project.kind === "practice";
const lower = (value: string) => value.toLowerCase();

/* ── Explorer ───────────────────────────────────────────────────────────── */

export type ExplorerItem = {
  id: string;
  name: string;
  group: TechnologyGroup;
  href: string;
  /** Where it sits in the systems described, from the editorial record. */
  role: string;
  /** The studio's own products that use it. */
  studio: number;
  /** Engineering studies that use it. */
  studies: number;
  people: number;
  usedWith: string[];
  published: boolean;
};

const toItem = (t: Technology): ExplorerItem => ({
  id: t.id,
  name: t.name,
  group: t.group,
  href: t.href,
  role: technologyCopy[t.id]?.role ?? "",
  studio: t.projects.filter((p) => !isStudy(p)).length,
  studies: t.projects.filter(isStudy).length,
  people: t.people.length,
  usedWith: t.usedWith.slice(0, 3),
  published: t.published,
});

export const explorerItems: ExplorerItem[] = technologies.map(toItem);
export const mostProjects = Math.max(
  ...explorerItems.map((t) => t.studio + t.studies),
  1,
);
export const mostPeople = Math.max(...explorerItems.map((t) => t.people), 1);

/* ── The blueprint ──────────────────────────────────────────────────────── */

export type LaneId = "interface" | "application" | "ai" | "data" | "cloud";

const laneDefs: { id: LaneId; label: string; groups: TechnologyGroup[] }[] = [
  { id: "interface", label: "Interface", groups: ["Frontend", "Mobile"] },
  { id: "application", label: "Application", groups: ["Backend"] },
  { id: "ai", label: "AI", groups: ["AI"] },
  { id: "data", label: "Data", groups: ["Data"] },
  { id: "cloud", label: "Cloud and operations", groups: ["Cloud", "DevOps"] },
];

/** The lanes of each tier of the drawing, top to bottom. */
export const tiers: LaneId[][] = [
  ["interface"],
  ["application", "ai"],
  ["data", "cloud"],
];

export type Lane = {
  id: LaneId;
  label: string;
  nodes: { id: string; name: string; href: string }[];
  /** Counts across every technology in the lane, with a page or not. */
  pages: number;
  records: number;
  people: number;
};

export const lanes: Lane[] = laneDefs.map((def) => {
  const all = technologies.filter((t) => def.groups.includes(t.group));
  const drawn = all.filter((t) => t.published);
  return {
    id: def.id,
    label: def.label,
    nodes: drawn.map((t) => ({ id: t.id, name: t.name, href: t.href })),
    pages: drawn.length,
    records: new Set(all.flatMap((t) => t.projects.map((p) => p.id))).size,
    people: new Set(all.flatMap((t) => t.people)).size,
  };
});

export const whole = {
  label: "Whole stack",
  pages: stats.technologies,
  records: stats.projects,
  people: stats.people,
};

const byName = new Map(technologies.map((t) => [t.name, t]));
const shared = (a: string, b: string) =>
  byName.get(a)?.projects.filter((p) => p.technologies.includes(b)).length ?? 0;

const tierOf = (lane: LaneId) => tiers.findIndex((t) => t.includes(lane));

export type Edge = { from: string; to: string; lanes: [LaneId, LaneId] };

/**
 * A line joins two technologies named on the same project record. Pairs seen
 * on two or more records are drawn; a technology left without a line gets its
 * single strongest pair, when it has one.
 */
export const edges: Edge[] = (() => {
  const nodes = lanes.flatMap((lane) =>
    lane.nodes.map((n) => ({ ...n, lane: lane.id, tier: tierOf(lane.id) })),
  );
  const pairs = nodes
    .flatMap((a) =>
      nodes
        .filter((b) => b.tier > a.tier)
        .map((b) => ({ a, b, n: shared(a.name, b.name) })),
    )
    .filter((p) => p.n > 0)
    .sort((x, y) => y.n - x.n);
  const kept = pairs.filter((p) => p.n >= 2);
  const joined = new Set(kept.flatMap((p) => [p.a.id, p.b.id]));
  for (const p of pairs) {
    if (p.n >= 2) continue;
    if (joined.has(p.a.id) && joined.has(p.b.id)) continue;
    if (!joined.has(p.a.id) || !joined.has(p.b.id)) {
      kept.push(p);
      joined.add(p.a.id);
      joined.add(p.b.id);
    }
  }
  return kept.map((p) => ({
    from: p.a.id,
    to: p.b.id,
    lanes: [p.a.lane, p.b.lane],
  }));
})();

/* ── Proven combinations ────────────────────────────────────────────────── */

export type Combo = {
  core: { name: string; href?: string }[];
  /** Other technologies named on the same records, most frequent first. */
  also: { name: string; href?: string }[];
  projects: ProjectEntry[];
  more?: { label: string; href: string };
};

/**
 * The sets of technologies named together on the most project records. Each
 * round takes the set with the most records still uncounted (a larger set
 * wins a tie), so every record is counted under one combination only.
 */
export const combos: Combo[] = (() => {
  const known = (project: ProjectEntry) =>
    project.technologies.filter((t) => byName.has(t));
  const weight = (name: string) => byName.get(name)?.projects.length ?? 0;
  let pool = projects.filter((p) => known(p).length >= 2);
  const out: Combo[] = [];

  while (out.length < 4) {
    const seen = new Map<string, { set: string[]; items: ProjectEntry[] }>();
    for (const project of pool) {
      const names = known(project);
      const sets: string[][] = [];
      for (let i = 0; i < names.length; i++)
        for (let j = i + 1; j < names.length; j++) {
          sets.push([names[i], names[j]]);
          for (let k = j + 1; k < names.length; k++)
            sets.push([names[i], names[j], names[k]]);
        }
      for (const set of sets) {
        const sorted = [...set].sort((a, b) => weight(b) - weight(a));
        const key = [...set].sort().join("|");
        const entry = seen.get(key) ?? { set: sorted, items: [] };
        entry.items.push(project);
        seen.set(key, entry);
      }
    }
    const sum = (set: string[]) => set.reduce((n, t) => n + weight(t), 0);
    const best = [...seen.values()]
      .filter((e) => e.items.length >= 2)
      .sort(
        (a, b) =>
          b.items.length - a.items.length ||
          b.set.length - a.set.length ||
          sum(b.set) - sum(a.set),
      )[0];
    if (!best) break;

    const tally = new Map<string, number>();
    for (const project of best.items)
      for (const name of known(project))
        if (!best.set.includes(name))
          tally.set(name, (tally.get(name) ?? 0) + 1);
    const also = [...tally.entries()]
      .sort((a, b) => b[1] - a[1] || weight(b[0]) - weight(a[0]))
      .slice(0, 3)
      .map(([name]) => name);
    const lead = best.set.map((n) => technologyHref(n)).find(Boolean);
    const link = (name: string) => ({ name, href: technologyHref(name) });

    out.push({
      core: best.set.map(link),
      also: also.map(link),
      projects: best.items,
      more: lead
        ? {
            label:
              best.items.length > 2
                ? `All ${best.items.length} records`
                : `More on ${best.set.find((n) => technologyHref(n))}`,
            href: lead,
          }
        : undefined,
    });
    pool = pool.filter((p) => !best.items.includes(p));
  }
  return out;
})();

export const projectKind = (project: ProjectEntry) =>
  isStudy(project) ? "Study" : "Studio product";

/* ── Who works in what ──────────────────────────────────────────────────── */

export type Row = { person: Specialist; cells: string[][] };

/** One row per specialist whose own stack names something in a layer. */
export const matrix: Row[] = specialists
  .map((person) => ({
    person,
    cells: layers.map((layer) =>
      technologies
        .filter(
          (t) =>
            t.group === layer &&
            person.stack.some((s) => lower(s) === lower(t.name)),
        )
        .map((t) => t.name),
    ),
  }))
  .filter((row) => row.cells.some((cell) => cell.length > 0));

export const layerPeople = layers.map(
  (_, i) => matrix.filter((row) => row.cells[i].length > 0).length,
);

export const unpublishedCount = technologies.filter((t) => !t.published).length;
export { stats };
