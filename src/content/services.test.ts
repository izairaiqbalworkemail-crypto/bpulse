import { describe, expect, it } from "vitest";
import { capabilities } from "./capabilities";
import { missions } from "./missions";
import { ladder } from "./ladder";
import { projects } from "./projects";
import { serviceItems, serviceLines } from "./services";

describe("services hub", () => {
  it("grounds every service line in published content", () => {
    const capabilityIds = new Set(capabilities.map((c) => c.id));
    const missionSlugs = new Set(missions.map((m) => m.slug));
    const projectIds = new Set(projects.map((p) => p.id));
    const rungIds = new Set(ladder.map((r) => r.id));

    for (const line of serviceLines) {
      expect(line.name.trim().length, line.id).toBeGreaterThan(3);
      expect(line.summary.length, line.id).toBeGreaterThan(40);
      expect(line.involves.length, line.id).toBeGreaterThan(80);
      expect(line.includes.length, line.id).toBeGreaterThanOrEqual(4);
      expect(line.notIncluded.length, line.id).toBeGreaterThan(40);
      expect(line.evidence.length, line.id).toBeGreaterThanOrEqual(2);
      expect(rungIds.has(line.startsAt), line.id).toBe(true);
      for (const id of line.capabilityIds)
        expect(capabilityIds.has(id), `${line.id} -> ${id}`).toBe(true);
      for (const slug of line.missionSlugs)
        expect(missionSlugs.has(slug), `${line.id} -> ${slug}`).toBe(true);
      for (const id of line.evidence)
        expect(projectIds.has(id), `${line.id} -> ${id}`).toBe(true);
    }
  });

  it("keeps the service names distinct and the anchors stable", () => {
    expect(new Set(serviceLines.map((l) => l.id)).size).toBe(serviceLines.length);
    expect(new Set(serviceLines.map((l) => l.name)).size).toBe(serviceLines.length);
    for (const line of serviceLines) expect(line.id).toMatch(/^[a-z0-9-]+$/);
  });

  it("offers one linkable item per service line", () => {
    expect(serviceItems).toHaveLength(serviceLines.length);
    for (const item of serviceItems) expect(item.href).toBe(`/services#${item.id}`);
  });
});