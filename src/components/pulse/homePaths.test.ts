import { describe, expect, it } from "vitest";
import { needs } from "@/content/capabilities";
import { findSpecialist } from "@/content/specialists";
import { resolveOrigin } from "@/lib/intake/origin";
import { homePath, homePaths, nextStepFor } from "./homePaths";

describe("homepage project routes", () => {
  it("has a distinct route for each audience and a stable default", () => {
    expect(homePaths.map((p) => p.id)).toEqual([
      "new-product",
      "existing",
      "ai",
    ]);
    expect(homePath("unknown")).toBe(homePath(null));
    expect(new Set(homePaths.map((p) => p.example.id)).size).toBe(3);
  });

  it.each(homePaths)(
    "keeps the $label route connected to published work and people",
    (path) => {
      expect(homePath(path.id)).toBe(path);
      expect(path.example.image).toMatch(/^\/projects\//);
      expect(path.example.image).not.toContain("/editorial/");
      expect(new Set(path.stories.map((s) => s.project.id)).size).toBe(4);
      for (const { project } of path.stories)
        // The studio's own products use their designed cover: the owner removed their screenshots.
        expect(project.image || project.art).toBeTruthy();
      for (const id of path.need.people)
        expect(findSpecialist(id)).toBeDefined();
      expect(nextStepFor(path.id)).toBe(path);
    }
  );

  it.each(needs)(
    "uses the published offer and a valid brief for $need",
    (need) => {
      const plan = nextStepFor(need.id);
      expect(plan.need).toBe(need);
      expect(plan.offer.id).toBe(need.ladderId);
      const target = new URL(plan.brief, "https://bpulse.dev");
      expect(target.pathname).toBe("/start");
      expect(
        resolveOrigin(Object.fromEntries(target.searchParams))
      ).toBeDefined();
      expect(resolveOrigin({ capability: need.capability })).toBeDefined();
    }
  );
});
