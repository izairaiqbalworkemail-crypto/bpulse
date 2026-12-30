/* eslint-disable @next/next/no-img-element -- ImageResponse renders embedded image bytes outside the browser. */
/**
 * The share image (Open Graph and Twitter, 1200 by 630) for every public
 * page. One renderer, a handful of panels, and one builder per kind of page.
 *
 * Every name, line, count and price is read from the content modules and
 * from src/content/seo-copy.ts. Nothing is typed here. The launch offer is
 * shown only while it runs, with the published price struck beside it.
 */
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ProjectIllustration } from "@/components/pulse/work/ProjectIllustration";
import { initialsOf, portraitSource } from "@/components/pulse/Portrait";
import { studyType } from "@/components/pulse/work/data";
import type { Capability } from "@/content/capabilities";
import {
  publishedIndustries,
  publishedTechnologies,
  stats,
  type Industry,
  type Technology,
} from "@/content/knowledge";
import { capabilities } from "@/content/capabilities";
import { guides, type Guide } from "@/content/guides";
import { ladder, type LadderRung } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import type { Mission } from "@/content/missions";
import { pricingLadder } from "@/content/pricing";
import { studioKindLabel } from "@/content/products";
import { getProject, projectStatusLabel, type ProjectEntry } from "@/content/projects";
import {
  capabilitySeo,
  industrySeo,
  missionSeo,
  seoCopy,
  technologySeo,
} from "@/content/seo-copy";
import { affiliationOf } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import type { StaticPublicRoute } from "@/lib/seo";
import {
  MARK_DOT,
  MARK_DOT_CIRCLE,
  MARK_INK,
  MARK_PATH,
  MARK_TILE,
  MARK_VIEWBOX,
} from "@/lib/mark";

export const cardSize = { width: 1200, height: 630 };

const C = {
  cloud: "#f8f9fc",
  white: "#ffffff",
  ink: "#171923",
  inkCard: "#222536",
  lineInk: "#32364a",
  line: "#e1e5f0",
  blue: "#3545ee",
  blueDeep: "#2632c9",
  blueSoft: "#8f9bff",
  mist: "#e3e8ff",
  coral: "#ff6547",
  sub: "#4b5166",
  mute: "#767c92",
  onInk: "#c9cde0",
};

const PANEL_W = 470;
const PANEL_H = 538;

type Stat = { value: number | string; label: string };
type PriceRow = { name: string; price: string; was?: string };

type Panel =
  | { kind: "brand" }
  | { kind: "art"; art: string; chips: string[] }
  | { kind: "cover"; src: string; ratio: number; padded: boolean; chips: string[] }
  | { kind: "photo"; src: string }
  | { kind: "initials"; initials: string }
  | { kind: "stats"; stats: Stat[]; chips: string[] }
  | { kind: "price"; meter: string; price: string; was?: string; note?: string }
  | { kind: "ladder"; rows: PriceRow[]; note?: string };

type Card = {
  /** The small kind label above the title. */
  label: string;
  title: string;
  /** A phrase inside the title, set in Pulse Blue. */
  accent?: string;
  subtitle: string;
  ground?: "cloud" | "ink";
  panel: Panel;
};

/* ── Pieces ─────────────────────────────────────────────────────────────── */

/** The mark, from the same drawing as src/components/Logo.tsx. */
function Mark({ size, tile = true }: { size: number; tile?: boolean }) {
  return (
    <svg width={size} height={size} viewBox={MARK_VIEWBOX}>
      {tile ? <rect width="500" height="500" fill={MARK_TILE} /> : null}
      <path d={MARK_PATH} fill={MARK_INK} />
      <circle
        cx={MARK_DOT_CIRCLE.cx}
        cy={MARK_DOT_CIRCLE.cy}
        r={MARK_DOT_CIRCLE.r}
        fill={MARK_DOT}
      />
    </svg>
  );
}

/** The line under the title: whole when it fits, else its first sentence. */
const SUBTITLE_MAX = 140;
const lead = (text: string) => {
  if (text.length <= SUBTITLE_MAX) return text;
  const first = text.match(/^.+?[.!?](?=\s)/)?.[0];
  if (first && first.length <= SUBTITLE_MAX) return first;
  const cut = text.slice(0, SUBTITLE_MAX);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "") + "…";
};

const titleSize = (length: number) =>
  length <= 12 ? 92 : length <= 20 ? 76 : length <= 32 ? 62 : length <= 44 ? 54 : 48;

/** The title as wrapped words, with the accent phrase in blue. */
function Title({ card, ink }: { card: Card; ink: boolean }) {
  const { title, accent } = card;
  const at = accent ? title.indexOf(accent) : -1;
  const parts: [string, boolean][] =
    at < 0 || !accent
      ? [[title, false]]
      : [
          [title.slice(0, at), false],
          [accent, true],
          [title.slice(at + accent.length), false],
        ];
  const size = titleSize(title.length);
  const words = parts.flatMap(([text, blue]) =>
    text
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ({ word, blue })),
  );
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        fontSize: size,
        lineHeight: 1.04,
        letterSpacing: size * -0.04,
        marginTop: 18,
      }}
    >
      {words.map(({ word, blue }, i) => (
        <span
          key={i}
          style={{
            marginRight: size * 0.24,
            color: blue ? (ink ? C.blueSoft : C.blue) : ink ? C.white : C.ink,
          }}
        >
          {word}
        </span>
      ))}
    </div>
  );
}

function Chips({ items, ink, onMist }: { items: string[]; ink: boolean; onMist?: boolean }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap" }}>
      {items.map((item) => (
        <span
          key={item}
          style={{
            display: "flex",
            fontSize: 21,
            padding: "7px 15px",
            marginRight: 9,
            marginTop: 9,
            borderRadius: 999,
            color: ink ? C.white : C.blueDeep,
            background: ink ? C.inkCard : onMist ? C.white : C.mist,
            border: ink ? `1px solid ${C.lineInk}` : "1px solid transparent",
          }}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

const priceSize = (length: number) =>
  length <= 4 ? 140 : length <= 6 ? 104 : length <= 9 ? 72 : 44;

/** "$630 to $4,200 per month" is set as the amount and a small tail. */
const splitPrice = (price: string): [string, string] => {
  const tail = price.match(/\s(per month)$/i);
  return tail ? [price.slice(0, tail.index), tail[1]] : [price, ""];
};

const frame = {
  display: "flex",
  width: PANEL_W,
  height: PANEL_H,
  borderRadius: 32,
  overflow: "hidden",
} as const;

function PanelView({ panel }: { panel: Panel }): ReactNode {
  switch (panel.kind) {
    case "brand":
      return (
        <div
          style={{ ...frame, background: C.blue, alignItems: "center", justifyContent: "center" }}
        >
          <Mark size={430} tile={false} />
          <div
            style={{
              display: "flex",
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 86,
              height: 10,
              background: C.coral,
            }}
          />
        </div>
      );
    case "art":
    case "cover": {
      // The frame takes the picture's own shape, so nothing is cropped. The
      // project drawings are made on a 4 by 3 board.
      const width = PANEL_W - 44;
      const ratio = panel.kind === "cover" ? panel.ratio : 4 / 3;
      const height = Math.round(Math.min(360, width / ratio));
      // A logo on a clear ground runs to its own edges, so it gets a margin.
      const inset = panel.kind === "cover" && panel.padded ? 40 : 0;
      return (
        <div
          style={{
            ...frame,
            flexDirection: "column",
            justifyContent: "center",
            background: C.mist,
            padding: 22,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width,
              height,
              background: panel.kind === "cover" ? C.white : "transparent",
              borderRadius: 18,
              overflow: "hidden",
            }}
          >
            {panel.kind === "cover" ? (
              <img
                src={panel.src}
                alt=""
                width={width - inset}
                height={height - inset}
                style={{ objectFit: "contain" }}
              />
            ) : (
              <ProjectIllustration project={{ art: panel.art }} width={width} height={height} />
            )}
          </div>
          <div
            style={{
              display: "flex",
              height: 6,
              width: 72,
              background: C.coral,
              marginTop: 26,
              marginBottom: 6,
              borderRadius: 3,
            }}
          />
          <Chips items={panel.chips} ink={false} onMist />
        </div>
      );
    }
    case "photo":
      return (
        <div style={{ ...frame, background: C.mist }}>
          <img
            src={panel.src}
            alt=""
            width={PANEL_W}
            height={PANEL_H}
            style={{ objectFit: "cover", objectPosition: "50% 22%" }}
          />
        </div>
      );
    case "initials":
      return (
        <div
          style={{
            ...frame,
            alignItems: "center",
            justifyContent: "center",
            background: `linear-gradient(160deg, ${C.mist}, #c9d2ff)`,
            color: C.blue,
            fontSize: 190,
            letterSpacing: -8,
          }}
        >
          {panel.initials}
        </div>
      );
    case "stats":
      return (
        <div
          style={{
            ...frame,
            flexDirection: "column",
            justifyContent: "space-between",
            background: C.ink,
            padding: 36,
            color: C.white,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            {panel.stats.map((stat, i) => (
              <div
                key={stat.label}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  paddingBottom: 14,
                  marginBottom: 14,
                  borderBottom: `1px solid ${C.lineInk}`,
                }}
              >
                <span
                  style={{
                    fontSize: panel.stats.length > 1 ? 112 : 168,
                    lineHeight: 1,
                    letterSpacing: -5,
                    color: i === 0 ? C.white : C.blueSoft,
                  }}
                >
                  {stat.value}
                </span>
                <span style={{ fontSize: 25, marginLeft: 16, color: C.onInk }}>{stat.label}</span>
              </div>
            ))}
          </div>
          <Chips items={panel.chips} ink />
        </div>
      );
    case "price": {
      const [amount, tail] = splitPrice(panel.price);
      const [wasAmount] = splitPrice(panel.was ?? "");
      return (
        <div
          style={{
            ...frame,
            flexDirection: "column",
            justifyContent: "space-between",
            background: C.ink,
            padding: 36,
            color: C.white,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", fontSize: 24, color: C.onInk }}>
            <div style={{ display: "flex", width: 12, height: 12, borderRadius: 6, background: C.coral, marginRight: 12 }} />
            {panel.meter}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {panel.was ? (
              <span
                style={{
                  fontSize: wasAmount.length > 9 ? 28 : 40,
                  color: C.mute,
                  textDecoration: "line-through",
                }}
              >
                {wasAmount}
              </span>
            ) : null}
            <span
              style={{ fontSize: priceSize(amount.length), lineHeight: 1.05, letterSpacing: -3 }}
            >
              {amount}
            </span>
            {tail ? <span style={{ fontSize: 26, color: C.onInk, marginTop: 4 }}>{tail}</span> : null}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              lineHeight: 1.3,
              paddingTop: 20,
              borderTop: `2px dashed ${C.lineInk}`,
              color: panel.was ? C.blueSoft : C.onInk,
            }}
          >
            {panel.note ?? ""}
          </div>
        </div>
      );
    }
    case "ladder":
      return (
        <div
          style={{
            ...frame,
            flexDirection: "column",
            background: C.ink,
            padding: "22px 32px",
            color: C.white,
          }}
        >
          {panel.rows.map((row, i) => (
            <div
              key={row.name}
              style={{
                display: "flex",
                flex: 1,
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: i ? `1px solid ${C.lineInk}` : "none",
              }}
            >
              <span style={{ fontSize: 22, color: C.onInk }}>{row.name}</span>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                <span style={{ fontSize: row.price.length > 18 ? 19 : 25 }}>{row.price}</span>
                {row.was ? (
                  <span style={{ fontSize: 16, color: C.mute, textDecoration: "line-through" }}>
                    {row.was}
                  </span>
                ) : null}
              </div>
            </div>
          ))}
          {panel.note ? (
            <div style={{ display: "flex", fontSize: 18, color: C.blueSoft, paddingTop: 12, borderTop: `2px dashed ${C.lineInk}` }}>
              {panel.note}
            </div>
          ) : null}
        </div>
      );
  }
}

/* ── The card ───────────────────────────────────────────────────────────── */

export function socialCard(card: Card) {
  const ink = card.ground === "ink";
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: cardSize.width,
        height: cardSize.height,
        padding: 46,
        alignItems: "center",
        justifyContent: "space-between",
        background: ink ? C.ink : C.cloud,
        color: ink ? C.white : C.ink,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 598,
          height: PANEL_H,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 36, letterSpacing: -1.4 }}>
          <Mark size={52} />
          <span style={{ marginLeft: 14 }}>bpulse</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                fontSize: 22,
                padding: "8px 16px",
                borderRadius: 999,
                color: ink ? C.white : C.blueDeep,
                background: ink ? C.inkCard : C.mist,
              }}
            >
              <div style={{ display: "flex", width: 10, height: 10, borderRadius: 5, background: C.coral, marginRight: 10 }} />
              {card.label}
            </div>
          </div>
          <Title card={card} ink={ink} />
          <div
            style={{
              display: "flex",
              fontSize: 26,
              lineHeight: 1.34,
              marginTop: 20,
              color: ink ? C.onInk : C.sub,
            }}
          >
            {lead(card.subtitle)}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 22, color: ink ? C.onInk : C.sub }}>
          <div style={{ display: "flex", width: 34, height: 4, borderRadius: 2, background: C.coral, marginRight: 12 }} />
          bpulse.dev
        </div>
      </div>
      <PanelView panel={card.panel} />
    </div>,
    cardSize,
  );
}

/* ── Pictures ───────────────────────────────────────────────────────────── */

/**
 * A file from /public as a data address the renderer can draw. WebP is
 * converted, and large originals are sized down, when sharp is installed.
 * Null when the file cannot be used, so the caller falls back to a drawing.
 */
async function picture(
  path: string,
  photo: boolean,
): Promise<{ src: string; ratio: number; padded: boolean } | null> {
  try {
    const file = await readFile(join(process.cwd(), "public", path));
    const extension = path.split(".").pop()?.toLowerCase() ?? "";
    try {
      const sharp = (await import("sharp")).default;
      const sized = sharp(file).resize({ width: 940, withoutEnlargement: true });
      const { data, info } = await (photo ? sized.jpeg({ quality: 86 }) : sized.png()).toBuffer({
        resolveWithObject: true,
      });
      return {
        src: `data:image/${photo ? "jpeg" : "png"};base64,${data.toString("base64")}`,
        ratio: info.width / info.height,
        padded: !photo && info.channels === 4,
      };
    } catch {
      if (!["png", "jpg", "jpeg"].includes(extension)) return null;
      return {
        src: `data:image/${extension === "png" ? "png" : "jpeg"};base64,${file.toString("base64")}`,
        ratio: cardSize.width / cardSize.height,
        padded: false,
      };
    }
  } catch {
    return null;
  }
}

/* ── One builder per kind of page ───────────────────────────────────────── */

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export async function projectCard(project: ProjectEntry) {
  // The same rule as the site's ProjectCover: the archived Clearance
  // screenshot shows an access error, so it gets the drawing.
  const cover =
    project.image && project.id !== "clearance" ? await picture(project.image, false) : null;
  return socialCard({
    label:
      project.kind === "studio"
        ? studioKindLabel(project.id, project.kind, projectStatusLabel[project.status])
        : studyType[project.kind],
    title: project.name,
    subtitle: project.scope,
    panel: cover
      ? { kind: "cover", ...cover, chips: project.technologies.slice(0, 3) }
      : { kind: "art", art: project.art, chips: project.technologies.slice(0, 3) },
  });
}

export async function personCard(person: Specialist) {
  const source = portraitSource(person);
  const photo = source ? await picture(source, true) : null;
  return socialCard({
    label: affiliationOf(person),
    title: person.name,
    subtitle: person.role,
    panel: photo
      ? { kind: "photo", src: photo.src }
      : { kind: "initials", initials: initialsOf(person.name) },
  });
}

export function capabilityCard(capability: Capability) {
  return socialCard({
    label: "Engineering service",
    title: capability.need,
    subtitle: capabilitySeo(capability).title,
    panel: {
      kind: "art",
      art: getProject(capability.focus).art,
      chips: capability.practice.slice(0, 3),
    },
  });
}

export function missionCard(mission: Mission) {
  return socialCard({
    label: "Engineering service",
    title: mission.name,
    subtitle: missionSeo(mission).title,
    panel: {
      kind: "art",
      art: mission.proof[0] ? getProject(mission.proof[0]).art : "architecture",
      chips: [],
    },
  });
}

export function industryCard(industry: Industry) {
  return socialCard({
    label: "Industry",
    title: industry.name,
    subtitle: industrySeo(industry).intro,
    panel: {
      kind: "stats",
      stats: [
        {
          value: industry.projects.length,
          label: plural(industry.projects.length, "project page", "project pages"),
        },
        {
          value: industry.technologies.length,
          label: plural(industry.technologies.length, "technology", "technologies"),
        },
      ],
      chips: industry.technologies.slice(0, 4),
    },
  });
}

export function guideCard(guide: Guide) {
  return socialCard({
    label: "Engineering guide",
    title: guide.h1,
    subtitle: guide.description,
    panel: { kind: "brand" },
  });
}

export function technologyCard(technology: Technology) {
  const counts: Stat[] = [
    {
      value: technology.projects.length,
      label: plural(technology.projects.length, "project page", "project pages"),
    },
    {
      value: technology.people.length,
      label: plural(technology.people.length, "specialist", "specialists"),
    },
  ].filter((stat) => stat.value > 0);
  return socialCard({
    label: `Technology · ${technology.group}`,
    title: technology.name,
    subtitle: technologySeo(technology).intro,
    panel: { kind: "stats", stats: counts, chips: technology.usedWith.slice(0, 4) },
  });
}

const offerNote = (now: Date) => {
  const offer = activeOffer(now);
  return offer ? `${offer.headline} until ${offerEndLabel(offer)}.` : undefined;
};

/** The engagement pages: the name, and the price as a ticket. */
const engagements: Partial<Record<StaticPublicRoute, LadderRung["id"]>> = {
  "/read": "read",
  "/session": "session",
  "/check": "check",
  "/first-slice": "slice",
  "/second-chair": "standing",
};

function engagementCard(route: StaticPublicRoute, id: LadderRung["id"], now: Date) {
  const rung = ladder.find((item) => item.id === id)!;
  const copy = seoCopy[route];
  const offer = offerPrice(id, now);
  // The public name of each engagement is the one the pricing page uses.
  const name = pricingLadder.find((row) => row.id === id)?.name ?? rung.name;
  return socialCard({
    label: "Engagement",
    title: name,
    accent: name.replace(/^The\s/, ""),
    subtitle: copy.title,
    panel: {
      kind: "price",
      meter: rung.meter,
      price: offer?.offer ?? rung.price,
      was: offer?.original,
      note: offer ? offerNote(now) : rung.credit,
    },
  });
}

/** The phrase set in blue on a fixed page's card. Each is part of its title. */
const accents: Partial<Record<StaticPublicRoute, string>> = {
  "/": "AI, web and mobile",
  "/pricing": "published in full",
  "/team": "AI, full stack, cloud and DevOps",
  "/work": "engineering studies",
  "/missions": "engineering services",
  "/how-it-works": "fixed-scope",
  "/start": "six questions",
  "/contact": "your project",
  "/guides": "shipping software",
};

const lastWords = (title: string) => title.split(" ").slice(-2).join(" ");

const pagePanels: Partial<Record<StaticPublicRoute, () => Panel>> = {
  "/work": () => ({
    kind: "stats",
    stats: [
      { value: stats.projects, label: "project pages" },
      { value: stats.industries, label: "industries" },
    ],
    chips: publishedIndustries.slice(0, 4).map((industry) => industry.short),
  }),
  "/team": () => ({
    kind: "stats",
    stats: [
      { value: stats.people, label: "specialist profiles" },
      { value: stats.capabilities, label: "disciplines" },
    ],
    chips: [],
  }),
  "/missions": () => ({
    kind: "stats",
    stats: [{ value: stats.capabilities, label: "disciplines" }],
    chips: capabilities.slice(0, 5).map((capability) => capability.need),
  }),
  "/industries": () => ({
    kind: "stats",
    stats: [
      { value: stats.industries, label: "industries" },
      { value: stats.projects, label: "project pages" },
    ],
    chips: publishedIndustries.slice(0, 4).map((industry) => industry.short),
  }),
  "/technologies": () => ({
    kind: "stats",
    stats: [{ value: stats.technologies, label: "technologies" }],
    chips: publishedTechnologies.slice(0, 5).map((technology) => technology.name),
  }),
  "/guides": () => ({
    kind: "stats",
    stats: [{ value: guides.length, label: "guides" }],
    chips: ["Stalled projects", "MVP cost", "LLM evaluation"],
  }),
};

const pageLabels: Partial<Record<StaticPublicRoute, string>> = {
  "/": "Product engineering studio",
  "/work": "Work",
  "/team": "People",
  "/missions": "Services",
  "/pricing": "Pricing",
  "/industries": "Industries",
  "/technologies": "Technologies",
  "/about": "About the studio",
  "/start": "Start a project",
  "/contact": "Contact",
  "/how-it-works": "How it works",
  "/products": "Studio products",
  "/guides": "Guides",
};

/** The share image for any fixed public page. */
export function pageCard(route: StaticPublicRoute, now: Date = new Date()) {
  const engagement = engagements[route];
  if (engagement) return engagementCard(route, engagement, now);

  const copy = seoCopy[route];
  const panel: Panel =
    route === "/pricing"
      ? {
          kind: "ladder",
          rows: pricingLadder.map((row) => {
            const offer = offerPrice(row.id, now);
            return { name: row.name, price: offer?.offer ?? row.price, was: offer?.original };
          }),
          note: offerNote(now),
        }
      : (pagePanels[route]?.() ?? { kind: "brand" });
  return socialCard({
    label: pageLabels[route] ?? "Breakthrough Pulse",
    title: copy.title,
    accent: accents[route] ?? lastWords(copy.title),
    subtitle: copy.intro,
    ground: route === "/" ? "ink" : "cloud",
    panel,
  });
}
