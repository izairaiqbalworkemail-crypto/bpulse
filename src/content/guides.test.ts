import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { guides, readingMinutes } from "./guides";
import { guideNotes, sources } from "./guide-notes";
import { specialists } from "./specialists";
import { seoFor } from "./seo-copy";

describe("guides", () => {
  it("has a unique slug and title per guide", () => {
    const slugs = guides.map((guide) => guide.slug);
    const titles = guides.map((guide) => guide.title);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("credits studio publications or an author in the public directory", () => {
    for (const guide of guides) {
      if (guide.authorId === null) {
        expect([
          "software-launch-checklist",
          "build-or-buy-software",
        ]).toContain(guide.slug);
        continue;
      }
      expect(
        specialists.some((person) => person.id === guide.authorId),
        `${guide.slug}: unknown author ${guide.authorId}`
      ).toBe(true);
    }
  });

  it("is long enough to answer its question", () => {
    for (const guide of guides) {
      expect(
        guide.sections.length,
        `${guide.slug}: sections`
      ).toBeGreaterThanOrEqual(4);
      expect(guide.faq.length, `${guide.slug}: faq`).toBeGreaterThanOrEqual(3);
      expect(
        guide.takeaways.length,
        `${guide.slug}: takeaways`
      ).toBeGreaterThanOrEqual(3);
      const words = guide.sections
        .flatMap((section) => [
          section.heading,
          ...section.paragraphs,
          ...(section.list ?? []),
        ])
        .join(" ")
        .split(/\s+/).length;
      expect(words, `${guide.slug}: body words`).toBeGreaterThanOrEqual(500);
    }
  });

  it("links to a public service page", () => {
    for (const guide of guides) {
      expect(
        seoFor(guide.related.href),
        `${guide.slug}: ${guide.related.href}`
      ).not.toBeNull();
    }
  });

  it("is dated and updated on or after publication", () => {
    for (const guide of guides) {
      expect(guide.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(guide.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(guide.updated).getTime()).toBeGreaterThanOrEqual(
        new Date(guide.published).getTime()
      );
    }
  });

  it("links a downloadable resource that exists", () => {
    for (const guide of guides) {
      if (!guide.resource) continue;
      expect(guide.resource.href.startsWith("/resources/")).toBe(true);
      expect(
        existsSync(join(process.cwd(), "public", guide.resource.href)),
        `${guide.slug}: ${guide.resource.href}`
      ).toBe(true);
    }
  });
});
describe("guide library", () => {
  it("pairs every guide with a unique cover, working next link, evidence and checklist", () => {
    const slugs = guides.map((g) => g.slug);
    expect(Object.keys(guideNotes).sort()).toEqual([...slugs].sort());
    expect(new Set(Object.values(guideNotes).map((n) => n.volume)).size).toBe(
      slugs.length
    );
    for (const guide of guides) {
      const notes = guideNotes[guide.slug];
      expect(readingMinutes(guide)).toBeGreaterThan(0);
      expect(slugs).toContain(notes.next);
      expect(notes.next).not.toBe(guide.slug);
      expect(notes.checklist.length).toBeGreaterThanOrEqual(4);
      expect(notes.sources.length).toBeGreaterThanOrEqual(2);
      for (const id of notes.sources)
        expect(sources[id].href).toMatch(/^(https:\/\/|\/pricing)/);
      if (typeof notes.example !== "string") {
        for (const row of notes.example.rows)
          expect(row.length).toBe(notes.example.headings.length);
      }
    }
  });
  it("keeps the practice set counts accurate", () => {
    const guide = guides.find((g) => g.slug === "llm-evaluation")!;
    const cases = readFileSync(
      join(process.cwd(), "public", guide.resource!.href),
      "utf8"
    )
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    expect(cases.length).toBe(40);
    expect(new Set(cases.map((item) => item.category)).size).toBe(7);
    expect(guide.resource!.note).toContain(
      "40 sample cases in seven categories"
    );
  });
});
