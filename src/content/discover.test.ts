import { describe, expect, it } from "vitest";
import { industryCopy, technologyCopy } from "./discover";
import { publishedIndustries, publishedTechnologies } from "./knowledge";
import { findCapability } from "./capabilities";
import { findProject } from "./projects";

const banned =
  /\b(our client|clients include|we built|we delivered|award|certified by|testimonial|rated \d|years of experience)/i;

describe("discover copy", () => {
  it("covers every published industry and nothing else", () => {
    expect(Object.keys(industryCopy).sort()).toEqual(
      publishedIndustries.map((i) => i.id).sort()
    );
  });

  it("covers every published technology and nothing else", () => {
    expect(Object.keys(technologyCopy).sort()).toEqual(
      publishedTechnologies.map((t) => t.id).sort()
    );
  });

  it("draws every industry problem from a project in that industry", () => {
    for (const industry of publishedIndustries) {
      const copy = industryCopy[industry.id];
      const ids = new Set(industry.projects.map((p) => p.id));
      expect(ids.has(copy.lead), `${industry.id} lead`).toBe(true);
      expect(copy.problems.length).toBeGreaterThan(0);
      for (const problem of copy.problems) {
        expect(problem.projects.length).toBeGreaterThan(0);
        for (const id of problem.projects) {
          expect(findProject(id), `${industry.id}: ${id}`).toBeDefined();
          expect(ids.has(id), `${industry.id}: ${id}`).toBe(true);
        }
      }
    }
  });

  it("draws every technology pattern from a project that uses it", () => {
    for (const technology of publishedTechnologies) {
      const copy = technologyCopy[technology.id];
      const ids = new Set(technology.projects.map((p) => p.id));
      expect(copy.patterns.length).toBeGreaterThan(0);
      for (const pattern of copy.patterns) {
        // A technology listed only in specialists' stacks has no project to
        // cite. One with projects must cite them.
        if (ids.size > 0)
          expect(pattern.projects.length, technology.id).toBeGreaterThan(0);
        for (const id of pattern.projects) {
          expect(findProject(id), `${technology.id}: ${id}`).toBeDefined();
          expect(ids.has(id), `${technology.id}: ${id}`).toBe(true);
        }
      }
    }
  });

  it("links a project-less technology to capabilities that exist", () => {
    for (const technology of publishedTechnologies) {
      const copy = technologyCopy[technology.id];
      if (technology.projects.length > 0) {
        expect(copy.related, technology.id).toBeUndefined();
        continue;
      }
      expect(copy.related?.length, technology.id).toBeGreaterThan(0);
      for (const id of copy.related ?? [])
        expect(findCapability(id), `${technology.id}: ${id}`).toBeDefined();
    }
  });

  it("has unique titles and descriptions, and an FAQ on every page", () => {
    const all = [...Object.values(industryCopy), ...Object.values(technologyCopy)];
    expect(new Set(all.map((c) => c.title)).size).toBe(all.length);
    expect(new Set(all.map((c) => c.description)).size).toBe(all.length);
    for (const copy of all) expect(copy.faq.length).toBeGreaterThan(0);
  });

  it("keeps the opening sentence and the short answers short", () => {
    const words = (text: string) => text.trim().split(/\s+/).length;
    for (const [id, copy] of Object.entries({ ...industryCopy, ...technologyCopy }))
      expect(words(copy.lede), id).toBeLessThanOrEqual(25);
    for (const [id, copy] of Object.entries(industryCopy))
      for (const problem of copy.problems.slice(0, 3)) {
        expect(problem.short, `${id}: ${problem.title}`).toBeDefined();
        expect(words(problem.short ?? ""), id).toBeLessThanOrEqual(18);
      }
  });

  it("makes no delivery, award or testimonial claim", () => {
    const text = JSON.stringify({ industryCopy, technologyCopy });
    expect(text).not.toMatch(banned);
  });
});
