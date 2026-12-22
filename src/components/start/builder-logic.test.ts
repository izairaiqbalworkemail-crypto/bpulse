import { describe, expect, it } from "vitest";
import {
  emptyAnswers,
  matchMissions,
  type BuilderAnswers,
} from "@/components/start/builder-logic";
import { goals, resolveGoal } from "@/content/goals";

function answers(patch: Partial<BuilderAnswers>): BuilderAnswers {
  return { ...emptyAnswers, ...patch };
}

describe("mission builder matching", () => {
  it("names nothing until there is something to match on", () => {
    const result = matchMissions(emptyAnswers);
    expect(result.ready).toBe(false);
    expect(result.matches).toEqual([]);
    expect(result.emptyReason).toBeNull();
  });

  it("opens the mission a condition closes", () => {
    const result = matchMissions(
      answers({ stage: "unshipped", conditions: ["staging-only", "no-deploy-path"] }),
    );
    expect(result.ready).toBe(true);
    expect(result.matches[0].mission.slug).toBe("ship-the-last-twenty");
    expect(result.matches[0].reasons.length).toBeGreaterThan(0);
  });

  it("says so honestly when the goal resolves to an offer, not a mission", () => {
    const result = matchMissions(answers({ goalId: "new-product" }));
    expect(result.ready).toBe(false);
    expect(result.matches).toEqual([]);
    expect(result.emptyReason).toContain("The First Slice");
  });

  it("lets a named goal outrank a stage alone", () => {
    const result = matchMissions(
      answers({ stage: "idea", goalId: "prove-model", conditions: ["no-evals"] }),
    );
    expect(result.matches[0].mission.slug).toBe("prove-the-model");
    expect(result.matches[0].reasons).toContain("This is the mission your goal resolves to.");
  });

  it("scores a constraint that names a known risk", () => {
    const result = matchMissions(
      answers({ stage: "shipped", constraints: ["security-review"] }),
    );
    expect(result.matches[0].mission.slug).toBe("compliance-grade");
  });

  it("never returns more than three missions", () => {
    const result = matchMissions(
      answers({
        stage: "unshipped",
        conditions: [
          "staging-only",
          "no-deploy-path",
          "no-observability",
          "env-drift",
          "no-release-owner",
        ],
      }),
    );
    expect(result.matches.length).toBeLessThanOrEqual(3);
  });
});

describe("hero goals", () => {
  it("resolves every goal to canonical data", () => {
    for (const goal of goals) {
      const resolved = resolveGoal(goal);
      expect(resolved.ladder).toBeTruthy();
      expect(resolved.price.length).toBeGreaterThan(0);
      expect(resolved.people.length).toBeGreaterThan(0);
      expect(resolved.deliverables.length).toBeGreaterThan(0);
    }
  });

  it("grounds every goal's evidence in a real case, or says there is none", () => {
    for (const goal of goals) {
      const resolved = resolveGoal(goal);
      if (resolved.lot) {
        expect(resolved.lot.client.length).toBeGreaterThan(0);
      }
    }
  });
});