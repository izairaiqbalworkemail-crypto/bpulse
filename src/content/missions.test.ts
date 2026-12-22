import { describe, expect, it } from "vitest";
import {
  allMissionsWithPrice,
  missionCategories,
  missionWithPrice,
  missions,
} from "@/content/missions";
import { getLot } from "@/content/lots";
import { getSignal } from "@/content/signals";
import { specialists } from "@/content/specialists";

describe("missions", () => {
  it("has unique slugs and a category that is declared", () => {
    const slugs = missions.map((mission) => mission.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const mission of missions) {
      expect(missionCategories).toContain(mission.category);
    }
  });

  it("points every proof at a lot that exists", () => {
    for (const mission of missions) {
      for (const slug of mission.proof) {
        expect(() => getLot(slug), `mission ${mission.slug}`).not.toThrow();
      }
    }
  });

  it("points every signal at the taxonomy", () => {
    for (const mission of missions) {
      expect(mission.signals.length).toBeGreaterThan(0);
      for (const id of mission.signals) {
        expect(() => getSignal(id), `mission ${mission.slug}`).not.toThrow();
      }
    }
  });

  it("names engineers who exist on the published bench", () => {
    for (const mission of allMissionsWithPrice()) {
      expect(mission.people.length).toBeGreaterThan(0);
      for (const person of mission.people) {
        expect(specialists.some((item) => item.id === person.id)).toBe(true);
      }
    }
  });

  it("prices every mission from the ladder, never from itself", () => {
    for (const mission of allMissionsWithPrice()) {
      expect(mission.ladder.id).toBe(mission.ladderId);
      expect(mission.ladder.price).not.toHaveLength(0);
      // A mission must not carry its own price field.
      expect(mission).not.toHaveProperty("price");
    }
  });

  it("states what it could not prove, and a wrong fit, for every mission", () => {
    for (const mission of missions) {
      expect(mission.notProven.length).toBeGreaterThan(10);
      expect(mission.wrongFit.length).toBeGreaterThan(10);
      expect(mission.acceptance.length).toBeGreaterThan(0);
      expect(mission.boundaries.length).toBeGreaterThan(0);
    }
  });

  it("resolves a mission by slug and rejects an unknown one", () => {
    expect(missionWithPrice("ship-the-last-twenty")?.slug).toBe(
      "ship-the-last-twenty",
    );
    expect(missionWithPrice("not-a-mission")).toBeNull();
  });
});