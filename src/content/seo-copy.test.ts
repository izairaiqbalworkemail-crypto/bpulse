import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { brand } from "@/config/brand";
import { TITLE_SUFFIX, isDisallowed, socialImagePath, staticPublicRoutes } from "@/lib/seo";
import { capabilities } from "./capabilities";
import { publishedIndustries, publishedTechnologies } from "./knowledge";
import { missions } from "./missions";
import { projects } from "./projects";
import {
  DESCRIPTION_MAX,
  DESCRIPTION_MIN,
  TITLE_MAX,
  localModels,
  metadataFor,
  personSeo,
  seoCopy,
  seoFor,
  type SeoCopy,
} from "./seo-copy";
import { specialists } from "./specialists";

vi.mock("@/lib/careers/registry", () => ({ listOpenings: async () => [] }));
const entries = await sitemap();
const paths = entries.map((entry) => entry.url.replace(brand.url, "") || "/");
const pages = paths.map((path) => [path, seoFor(path)] as const);
const written = pages.filter((page): page is readonly [string, SeoCopy] => page[1] !== null);

const everyString = (copy: SeoCopy) => [
  copy.title,
  copy.description,
  copy.h1,
  copy.intro,
  ...(copy.faq ?? []).flatMap((item) => [item.question, item.answer]),
];

/**
 * Claims the studio cannot evidence. A study is not a client engagement, and
 * there are no verified reviews, rankings, awards or certifications.
 */
const BANNED: { name: string; re: RegExp }[] = [
  { name: "our client", re: /\bour clients?\b/i },
  { name: "clients include", re: /\bclients? (include|such as|like)\b/i },
  { name: "trusted by", re: /\btrusted by\b/i },
  { name: "delivered for", re: /\b(delivered|built|shipped) for [A-Z]/ },
  { name: "guarantee", re: /\bguarante/i },
  { name: "award", re: /\baward/i },
  // The industry pages say in so many words that nothing on them is a
  // certification. That denial is allowed. A claim to hold one is not.
  {
    name: "certified",
    re: /\b(is|are|fully|officially) certified\b|\bcertified (engineers?|developers?|team|partner|experts?)\b|\bcertifications? (in|from|by|held)\b/i,
  },
  { name: "compliant", re: /\b(HIPAA|SOC ?2|GDPR|ISO ?27001|PCI)[- ](compliant|certified|ready)\b/i },
  { name: "ranking", re: /(#1|\bnumber[- ]one\b|\btop[- ]rated\b|\bbest[- ]in[- ]class\b|\bworld[- ]class\b|\bleading\b|\baward[- ]winning\b)/i },
  { name: "superlative", re: /\b(best|top|expert|experts|unmatched|cutting[- ]edge|revolutionary)\b/i },
  { name: "rating", re: /\b(\d(\.\d)?[- ]stars?|five[- ]star|rated|reviews? from)\b/i },
  { name: "testimonial", re: /\btestimonial/i },
  { name: "result", re: /\b(\d+%|\d+x) (faster|more|increase|growth|higher|lower|reduction)\b/i },
  { name: "proven", re: /\b(proven|track record|success stor)/i },
  { name: "satisfaction", re: /\b(satisf|happy clients|\d+\+ (clients|projects|years))/i },
];

/** The words src/content/public-voice.test.ts keeps off the site. */
const VOICE: RegExp[] = [
  /\bLOT\b/,
  /\bthe record\b/i,
  /\btrace\b/i,
  /\bsignals\b/i,
  /\barrived\b/i,
  /\badmitted\b/i,
  /\brung\b/i,
  /\bdeployments?\b/i,
  /\bstanding\b/i,
  /\bclosed\b/i,
];

describe("search copy", () => {
  it("covers every fixed public page in the sitemap", () => {
    expect(Object.keys(seoCopy).sort()).toEqual([...staticPublicRoutes].sort());
    for (const route of staticPublicRoutes) expect(paths).toContain(route);
  });

  it("covers every page in the sitemap, fixed or generated", () => {
    const missing = pages.filter(([, copy]) => copy === null).map(([path]) => path);
    expect(missing).toEqual([]);
    expect(paths.length).toBeGreaterThanOrEqual(
      staticPublicRoutes.length +
        projects.length +
        capabilities.length +
        missions.length +
        publishedIndustries.length +
        publishedTechnologies.length +
        specialists.length * 2,
    );
  });

  it("gives every page a unique title and description", () => {
    const dupes = (values: string[]) =>
      values.filter((value, i) => values.indexOf(value) !== i);
    expect(dupes(written.map(([, c]) => c.title))).toEqual([]);
    expect(dupes(written.map(([, c]) => c.description))).toEqual([]);
  });

  it("keeps titles and descriptions inside the limits", () => {
    const problems: string[] = [];
    for (const [path, copy] of written) {
      if (copy.title.length === 0 || copy.title.length > TITLE_MAX)
        problems.push(`${path}: title is ${copy.title.length} characters: ${copy.title}`);
      if (copy.title.includes(TITLE_SUFFIX.trim()) || /bpulse/i.test(copy.title))
        problems.push(`${path}: title carries the brand suffix`);
      if (
        copy.description.length < DESCRIPTION_MIN ||
        copy.description.length > DESCRIPTION_MAX
      )
        problems.push(
          `${path}: description is ${copy.description.length} characters: ${copy.description}`,
        );
      if (!copy.h1.trim() || !copy.intro.trim()) problems.push(`${path}: empty heading or intro`);
      if (/undefined|null|\[object|NaN/.test(everyString(copy).join(" ")))
        problems.push(`${path}: an unfilled value`);
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("answers real questions on the main commercial pages", () => {
    const commercial = [
      "/",
      "/pricing",
      "/missions",
      "/work",
      "/read",
      "/session",
      "/check",
      "/first-slice",
      "/second-chair",
      "/start",
    ] as const;
    for (const route of commercial) {
      const faq = seoCopy[route].faq ?? [];
      expect(faq.length, route).toBeGreaterThanOrEqual(3);
      expect(faq.length, route).toBeLessThanOrEqual(4);
      for (const item of faq) {
        expect(item.question.trim().length, route).toBeGreaterThan(10);
        expect(item.answer.trim().length, route).toBeGreaterThan(40);
      }
    }
  });

  it("makes no claim the studio cannot evidence", () => {
    const hits: string[] = [];
    for (const [path, copy] of written)
      for (const value of everyString(copy)) {
        for (const rule of BANNED)
          if (rule.re.test(value)) hits.push(`${path}: "${value}" (${rule.name})`);
        for (const re of VOICE) if (re.test(value)) hits.push(`${path}: "${value}" (${re})`);
      }
    expect(hits, hits.join("\n")).toEqual([]);
  });

  it("says nothing about a person beyond the public name and role", () => {
    for (const person of specialists) {
      const bare = personSeo({ id: person.id, name: person.name, role: person.role });
      expect(personSeo(person)).toEqual(bare);
    }
  });

  it("builds metadata with a canonical address and no doubled brand", () => {
    const home = metadataFor("/");
    expect(home.alternates?.canonical).toBe(brand.url);
    const pricing = metadataFor("/pricing?utm_source=x");
    expect(pricing.alternates?.canonical).toBe(`${brand.url}/pricing`);
    expect(pricing.title).toBe(seoCopy["/pricing"].title);
    expect(() => metadataFor("/admin")).toThrow();
  });
});

describe("sitemap and robots", () => {
  it("lists each address once, with nothing private or under preview", () => {
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths) {
      expect(isDisallowed(path), path).toBe(false);
      expect(path).not.toMatch(/^\/(preview|admin|studio|portal|api|access|brief|report|design)(\/|$)/);
      expect(path).not.toMatch(/\[|\?|#/);
    }
    for (const entry of entries) {
      expect(entry.url.startsWith(brand.url)).toBe(true);
      expect(entry.url.endsWith("/")).toBe(false);
      expect(String(entry.lastModified)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("blocks private areas and keeps their public landing pages open", () => {
    const rules = robots().rules;
    const groups = Array.isArray(rules) ? rules : [rules];
    const disallow = groups[0].disallow as string[];
    for (const blocked of ["/preview", "/admin", "/studio", "/portal", "/api/"])
      expect(disallow).toContain(blocked);
    for (const group of groups) {
      expect(group.disallow, String(group.userAgent)).toEqual(disallow);
    }
    for (const blocked of [
      "/preview/pricing",
      "/admin/login",
      "/studio/x",
      "/portal",
      "/api/contact",
      "/read/abc123",
      "/match/abc123",
      "/brief/abc123",
      "/report/abc",
    ])
      expect(isDisallowed(blocked), blocked).toBe(true);
    for (const open of ["/read", "/match", "/pricing", "/", "/careers"])
      expect(isDisallowed(open), open).toBe(false);
  });
});

describe("share images", () => {
  /** "/work/deepidv/opengraph-image" is served by src/app/work/[slug]/opengraph-image.tsx. */
  const sourceOf = (image: string) => {
    const dir = image.replace(/\/opengraph-image$/, "");
    const fixed = join(process.cwd(), "src/app", dir, "opengraph-image.tsx");
    if (existsSync(fixed)) return fixed;
    const parent = dir.split("/").slice(0, -1).join("/");
    const generated = join(process.cwd(), "src/app", parent, "[slug]", "opengraph-image.tsx");
    return existsSync(generated) ? generated : null;
  };

  it("gives every page in the sitemap an image file of its own section", () => {
    const missing: string[] = [];
    for (const path of paths) {
      const image = socialImagePath(path);
      if (!image || !sourceOf(image)) missing.push(path);
    }
    expect(missing).toEqual([]);
  });

  it("gives every fixed page and every project, person and topic its own image", () => {
    const own = paths.filter((path) => !/^\/(direct|legal)\/./.test(path));
    const images = own.map((path) => socialImagePath(path));
    expect(new Set(images).size).toBe(own.length);
    for (const path of own)
      expect(socialImagePath(path)).toBe(`${path === "/" ? "" : path}/opengraph-image`);
  });

  it("points Open Graph and Twitter at the page's own image, never the shared one", () => {
    for (const path of paths) {
      const meta = metadataFor(path);
      const image = socialImagePath(path);
      const og = meta.openGraph?.images as { url: string; width: number; height: number }[];
      expect(og[0].url, path).toBe(image);
      expect([og[0].width, og[0].height], path).toEqual([1200, 630]);
      expect(og[0].url, path).not.toBe(brand.ogImage);
      const twitter = meta.twitter as { card?: string; images?: string[] };
      expect(twitter.card, path).toBe("summary_large_image");
      expect(twitter.images, path).toEqual([image]);
    }
  });

  it("names no image for a private or unknown path", () => {
    for (const path of ["/admin", "/studio/briefs", "/read/abc123", "/work/a/b", "/nope"])
      expect(socialImagePath(path), path).toBeNull();
    expect(socialImagePath("/pricing/?utm=x")).toBe("/pricing/opengraph-image");
  });
});

describe("keyword themes", () => {
  const text = (path: string) => {
    const copy = seoFor(path)!;
    return `${copy.title} ${copy.description}`;
  };

  it("carries each theme on the page whose content supports it", () => {
    expect(text("/")).toMatch(/AI product engineering/);
    expect(text("/first-slice")).toMatch(/MVP development/);
    expect(text("/team")).toMatch(/Hire engineers for your product/);
    expect(text("/missions/ai")).toMatch(/LLM and RAG/);
    expect(text("/missions/ai")).toMatch(/production/);
    expect(text("/missions/model-in-the-product")).toMatch(/production/);
    expect(text("/technologies/rag")).toMatch(/RAG development/);
    expect(text("/technologies/llms")).toMatch(/LLM engineering/);
  });

  it("mentions local language models only while a specialist lists them", () => {
    const named = specialists.some((person) =>
      person.focus.some((item) => /local language models/i.test(item)),
    );
    expect(localModels).toBe(named);
    expect(/local language models/i.test(text("/technologies/llms"))).toBe(named);
    for (const [path, copy] of written)
      if (path !== "/technologies/llms")
        expect(`${copy.title} ${copy.description}`, path).not.toMatch(/local language models|self-hosted/i);
  });

  it("does not sell staff by the hour", () => {
    for (const [path, copy] of written)
      expect(everyString(copy).join(" "), path).not.toMatch(
        /\b(dedicated developers?|staff augmentation|hire developers? (hourly|by the hour))\b/i,
      );
  });
});
