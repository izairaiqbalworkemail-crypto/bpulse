import { brandLogo, brandMarkWide } from "@/lib/brand-marks";
import { edges, lanes, tiers, whole, type LaneId } from "./data";

/**
 * The geometry of the hero drawing, worked out on the server so the client
 * part receives plain numbers and none of the content model.
 */

export const W = 720;
const LANE_H = 88;
const GAP = 56;
const SIDE = 40;
const NODE_H = 32;
const PAD = 16;
export const H = tiers.length * LANE_H + (tiers.length - 1) * GAP;

const nodeWidth = (name: string) =>
  Math.round(name.length * 7.3 + 28 + (brandMarkWide(name) ? 36 : brandLogo(name) ? 22 : 0));

export type DrawnNode = {
  id: string;
  name: string;
  href: string;
  lane: LaneId;
  x: number;
  y: number;
  w: number;
  h: number;
};
export type DrawnLane = {
  id: LaneId;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pages: number;
  records: number;
  people: number;
};
export type DrawnEdge = {
  d: string;
  lanes: LaneId[];
  a: [number, number];
  b: [number, number];
};

const drawnLanes: DrawnLane[] = [];
const drawnNodes: DrawnNode[] = [];

tiers.forEach((tier, row) => {
  const items = tier.map((id) => lanes.find((l) => l.id === id)!);
  const natural = items.map(
    (lane) =>
      lane.nodes.reduce((n, node) => n + nodeWidth(node.name), 0) +
      12 * Math.max(lane.nodes.length - 1, 0) +
      PAD * 2,
  );
  const total = natural.reduce((a, b) => a + b, 0);
  const free = W - SIDE * (items.length - 1) - total;
  let x = 0;
  items.forEach((lane, i) => {
    const w = Math.round(natural[i] + (free * natural[i]) / total);
    const y = row * (LANE_H + GAP);
    drawnLanes.push({
      id: lane.id,
      label: lane.label,
      x,
      y,
      w,
      h: LANE_H,
      pages: lane.pages,
      records: lane.records,
      people: lane.people,
    });
    const widths = lane.nodes.map((n) => nodeWidth(n.name));
    const used = widths.reduce((a, b) => a + b, 0);
    const gap =
      lane.nodes.length > 1 ? (w - PAD * 2 - used) / (lane.nodes.length - 1) : 0;
    let nx = x + PAD;
    lane.nodes.forEach((node, j) => {
      drawnNodes.push({
        ...node,
        lane: lane.id,
        x: Math.round(nx),
        y: y + 42,
        w: widths[j],
        h: NODE_H,
      });
      nx += widths[j] + gap;
    });
    x += w + SIDE;
  });
});

const nodeById = new Map(drawnNodes.map((n) => [n.id, n]));
const centre = (n: DrawnNode) => n.x + n.w / 2;

/** A polyline with rounded corners, as a path. */
function route(points: [number, number][], r = 6) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    const before = Math.min(r, Math.hypot(x - px, y - py) / 2);
    const after = Math.min(r, Math.hypot(nx - x, ny - y) / 2);
    const ax = x - Math.sign(x - px) * before;
    const ay = y - Math.sign(y - py) * before;
    const bx = x + Math.sign(nx - x) * after;
    const by = y + Math.sign(ny - y) * after;
    d += `L${ax} ${ay}Q${x} ${y} ${bx} ${by}`;
  }
  const last = points[points.length - 1];
  return `${d}L${last[0]} ${last[1]}`;
}

const tierOfNode = (n: DrawnNode) => Math.round(n.y / (LANE_H + GAP));

/** Each line leaves its node from its own port, left to right by target. */
const outPorts = new Map<string, number>();
for (const node of drawnNodes) {
  const mine = edges
    .filter((e) => e.from === node.id)
    .sort((a, b) => centre(nodeById.get(a.to)!) - centre(nodeById.get(b.to)!));
  mine.forEach((e, i) =>
    outPorts.set(
      `${e.from}>${e.to}`,
      Math.round(centre(node) + (i - (mine.length - 1) / 2) * 9),
    ),
  );
}

/**
 * Lines that end at the same technology share one horizontal run, so each
 * gap between tiers holds a few parallel buses instead of a tangle. A line
 * that skips a tier goes down the channel between that tier's lanes.
 */
const targets = [...new Set(edges.map((e) => e.to))]
  .map((id) => nodeById.get(id)!)
  .sort((a, b) => centre(a) - centre(b));
const gapTop = (gap: number) => gap * (LANE_H + GAP) + LANE_H;
const channel = (tier: number) => {
  const inTier = drawnLanes.filter((l) => Math.round(l.y / (LANE_H + GAP)) === tier);
  return inTier.length > 1 ? inTier[0].x + inTier[0].w + SIDE / 2 : W + 12;
};
/** The buses each gap carries, in order, by the technology they end at. */
const buses = new Map<number, string[]>();
for (const target of targets) {
  const sources = edges.filter((e) => e.to === target.id);
  const from = Math.min(...sources.map((e) => tierOfNode(nodeById.get(e.from)!)));
  for (let gap = from; gap < tierOfNode(target); gap++)
    buses.set(gap, [...(buses.get(gap) ?? []), target.id]);
}
const busY = (gap: number, target: string) => {
  const list = buses.get(gap) ?? [];
  const step = Math.min(10, (GAP - 20) / Math.max(list.length - 1, 1));
  const start = gapTop(gap) + (GAP - step * (list.length - 1)) / 2;
  return Math.round(start + list.indexOf(target) * step);
};
/** Skipping lines keep apart in the channel. */
const skipping = edges.filter(
  (e) => tierOfNode(nodeById.get(e.to)!) - tierOfNode(nodeById.get(e.from)!) > 1,
);

const drawnEdges: DrawnEdge[] = edges.map((e) => {
  const from = nodeById.get(e.from)!;
  const to = nodeById.get(e.to)!;
  const x1 = outPorts.get(`${e.from}>${e.to}`)!;
  const x2 = Math.round(centre(to));
  const y1 = from.y + from.h;
  const y2 = to.y;
  const points: [number, number][] = [[x1, y1]];
  let x = x1;
  for (let gap = tierOfNode(from); gap < tierOfNode(to); gap++) {
    const y = busY(gap, to.id);
    const last = gap === tierOfNode(to) - 1;
    const nx = last
      ? x2
      : Math.round(channel(gap + 1) + (skipping.indexOf(e) - (skipping.length - 1) / 2) * 9);
    points.push([x, y], [nx, y]);
    x = nx;
  }
  points.push([x2, y2]);
  return {
    d: route(points),
    lanes: e.lanes,
    a: [x1, y1],
    b: [x2, y2],
  };
});

export const blueprint = {
  width: W,
  height: H,
  lanes: drawnLanes,
  nodes: drawnNodes,
  edges: drawnEdges,
  whole,
};
export type BlueprintData = typeof blueprint;
