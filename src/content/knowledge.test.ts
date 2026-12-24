import { describe, expect, it } from "vitest";
import {
  buildSearchIndex,
  industries,
  publishedIndustries,
  publishedTechnologies,
  search,
  stats,
  validateKnowledge,
  EVIDENCE_THRESHOLD,
} from "./knowledge";
import { projects } from "./projects";

describe("knowledge model", () => {
  it("has no broken relationships", () => {
    expect(validateKnowledge()).toEqual([]);
  });

  it("places every project in exactly one industry", () => {
    const placed = industries.flatMap((i) => i.projects.map((p) => p.id));
    expect(placed.sort()).toEqual(projects.map((p) => p.id).sort());
  });

  it("publishes a page only where the evidence supports it", () => {
    for (const page of publishedIndustries)
      expect(page.projects.length).toBeGreaterThanOrEqual(EVIDENCE_THRESHOLD);
    for (const page of publishedTechnologies)
      expect(
        page.projects.length >= EVIDENCE_THRESHOLD ||
          page.people.length >= 2 ||
          (page.projects.length >= 1 && page.people.length >= 1)
      ).toBe(true);
  });

  it("derives its figures from the records", () => {
    expect(stats.projects).toBe(projects.length);
    expect(stats.industries).toBe(publishedIndustries.length);
  });

  it("finds a project by name and by technology", () => {
    const index = buildSearchIndex();
    expect(new Set(index.map((e) => e.href)).size).toBe(index.length);
    expect(search(index, "deepidv")[0]?.href).toBe("/work/deepidv");
    expect(search(index, "rails").length).toBeGreaterThan(0);
    expect(search(index, "zzzz-no-match")).toEqual([]);
  });
});
