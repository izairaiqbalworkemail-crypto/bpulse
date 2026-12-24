import { describe, expect, it } from "vitest";
import { ladderPrices } from "@/content/ladder";
import { estimateMvpCost, type EstimateInput } from "./mvp-cost-logic";

const base: EstimateInput = {
  existing: "none",
  features: "one",
  integrations: [],
  deadline: false,
};

const inBand = (low: number, high: number) => {
  expect(low).toBeGreaterThanOrEqual(ladderPrices.closeMin);
  expect(high).toBeLessThanOrEqual(ladderPrices.closeMax);
  expect(high).toBeGreaterThanOrEqual(low);
};

describe("mvp cost estimator", () => {
  it("reads a stalled codebase before quoting a build", () => {
    const estimate = estimateMvpCost({ ...base, existing: "stalled" });
    expect(estimate.firstStep.name).toBe("The Check");
    expect(estimate.range).not.toBeNull();
    inBand(estimate.range!.low, estimate.range!.high);
  });

  it("gives one feature the fixed published first-slice price and no range", () => {
    const estimate = estimateMvpCost(base);
    expect(estimate.firstStep.name).toBe("The First Slice");
    expect(estimate.firstStep.price).toBe("$7,500");
    expect(estimate.range).toBeNull();
  });

  it("keeps one feature at the first slice even with integrations", () => {
    const estimate = estimateMvpCost({ ...base, integrations: ["payments", "ai"] });
    expect(estimate.firstStep.name).toBe("The First Slice");
    expect(estimate.range).toBeNull();
  });

  it("starts a full build with a written scope", () => {
    const estimate = estimateMvpCost({ ...base, features: "few" });
    expect(estimate.firstStep.name).toBe("The Session");
    expect(estimate.range).not.toBeNull();
    inBand(estimate.range!.low, estimate.range!.high);
  });

  it("never leaves the published band, whatever the inputs", () => {
    const cases: EstimateInput[] = [
      { existing: "some", features: "few", integrations: [], deadline: false },
      { existing: "some", features: "several", integrations: ["api"], deadline: true },
      {
        existing: "stalled",
        features: "several",
        integrations: ["accounts", "payments", "api", "ai"],
        deadline: true,
      },
    ];
    for (const input of cases) {
      const estimate = estimateMvpCost(input);
      expect(estimate.range).not.toBeNull();
      inBand(estimate.range!.low, estimate.range!.high);
    }
  });

  it("states its assumptions on every result", () => {
    expect(estimateMvpCost(base).assumptions.length).toBeGreaterThanOrEqual(4);
  });
});