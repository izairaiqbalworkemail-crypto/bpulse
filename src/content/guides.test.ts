import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { guides } from "./guides";
import { specialists } from "./specialists";
import { seoFor } from "./seo-copy";

describe("guides", () => {
  it("has a unique slug and title per guide", () => {
    const slugs = guides.map((guide) => guide.slug);
    const titles = guides.map((guide) => guide.title);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("names an author who exists in the public directory", () => {
    for (const guide of guides) {
      expect(
        specialists.some((person) => person.id === guide.authorId),
        `${guide.slug}: unknown author ${guide.authorId}`,
      ).toBe(true);
    }
  });

  it("is long enough to answer its question", () => {
    for (const guide of guides) {
      expect(guide.sections.length, `${guide.slug}: sections`).toBeGreaterThanOrEqual(4);
      expect(guide.faq.length, `${guide.slug}: faq`).toBeGreaterThanOrEqual(3);
      expect(guide.takeaways.length, `${guide.slug}: takeaways`).toBeGreaterThanOrEqual(3);
      const words = guide.sections
        .flatMap((section) => [section.heading, ...section.paragraphs, ...(section.list ?? [])])
        .join(" ")
        .split(/\s+/).length;
      expect(words, `${guide.slug}: body words`).toBeGreaterThanOrEqual(500);
    }
  });

  it("links to a public service page", () => {
    for (const guide of guides) {
      expect(seoFor(guide.related.href), `${guide.slug}: ${guide.related.href}`).not.toBeNull();
    }
  });

  it("is dated and updated on or after publication", () => {
    for (const guide of guides) {
      expect(guide.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(guide.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(guide.updated).getTime()).toBeGreaterThanOrEqual(
        new Date(guide.published).getTime(),
      );
    }
  });

  it("links a downloadable resource that exists", () => {
    for (const guide of guides) {
      if (!guide.resource) continue;
      expect(guide.resource.href.startsWith("/resources/")).toBe(true);
      expect(
        existsSync(join(process.cwd(), "public", guide.resource.href)),
        `${guide.slug}: ${guide.resource.href}`,
      ).toBe(true);
    }
  });
});