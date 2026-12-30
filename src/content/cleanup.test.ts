import { describe, expect, it } from "vitest";
import { budgets, recommendCleanup } from "@/lib/intake/cleanup";
import { cleanupPackages, cleanupPrice } from "./cleanup";
import { cleanupTerms, cleanupTools } from "./cleanup-tools";

describe("Cleanup tools", () => {
  it("recognizes every listed provider in a project description", () => {
    for (const { name } of cleanupTools) {
      expect("I built the app with " + name.toLowerCase() + ".").toMatch(cleanupTerms);
    }
    expect("We sell bolts and screws.").not.toMatch(cleanupTerms);
  });

  it("assigns a unique choice and checklist entry to each tool", () => {
    for (const key of ["name", "check"] as const) {
      const values = cleanupTools.map((tool) => tool[key].trim());
      expect(values).not.toContain("");
      expect(new Set(values).size).toBe(values.length);
    }
  });
});

describe("Vibe Code Cleanup starting points", () => {
  const prototype = {
    live: false,
    payingOrActive: false,
    sensitive: false,
    unsure: false,
    definedRepair: true,
    budget: "sprint",
  } as const;

  it("keeps paid scopes conditional and ties budget bands to their starting prices", () => {
    expect(cleanupPrice("review")).toBe("Free");
    expect(cleanupPrice("enterprise")).toBe("Custom scope");
    for (const id of ["audit", "sprint", "rescue"] as const) {
      const amount = "$" + cleanupPackages[id].from.toLocaleString("en-US");
      expect(cleanupPrice(id)).toBe("From " + amount);
      expect(budgets[id].startsWith(amount)).toBe(true);
    }
  });

  it("suggests a free first look for an open budget, a low budget or uncertain needs", () => {
    expect(recommendCleanup({ ...prototype, budget: "" }).id).toBe("review");
    expect(recommendCleanup({ ...prototype, budget: "review" }).id).toBe("review");
    expect(recommendCleanup({ ...prototype, unsure: true }).id).toBe("review");
  });

  it("respects scope, budget and live workflows", () => {
    expect(recommendCleanup(prototype).id).toBe("sprint");
    expect(recommendCleanup({ ...prototype, definedRepair: false }).id).toBe("audit");
    expect(recommendCleanup({ ...prototype, budget: "audit" }).id).toBe("audit");
    expect(recommendCleanup({ ...prototype, live: true }).id).toBe("audit");
    expect(recommendCleanup({ ...prototype, budget: "enterprise" }).id).toBe("enterprise");
    expect(
      recommendCleanup({ ...prototype, budget: "rescue", payingOrActive: true, sensitive: true }).id
    ).toBe("rescue");
  });
});
