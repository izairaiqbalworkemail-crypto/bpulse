import { describe, expect, it } from "vitest";
import { compareBuildBuy, usd, type BuildBuyInput } from "./build-vs-buy-logic";

const base: BuildBuyInput = {
  teamSize: 2,
  engineerCost: 60_000,
  hireMonths: 3,
  projectMonths: 9,
  agencyQuote: 60_000,
  managementHours: 4,
  managementRate: 120,
  buyAnnual: 12_000,
  buySetupMonths: 2,
  buyCoverage: 70,
  horizonMonths: 12,
};

describe("build versus buy", () => {
  it("returns one option per route, in a stable order", () => {
    const result = compareBuildBuy(base);
    expect(result.options.map((o) => o.id)).toEqual(["hire", "studio", "buy"]);
    for (const option of result.options) {
      expect(option.total).toBeGreaterThan(0);
      expect(option.costPerScope).toBeGreaterThanOrEqual(option.total);
      expect(option.monthsToValue).toBeGreaterThanOrEqual(0);
      expect(option.coverage).toBeGreaterThan(0);
      expect(option.coverage).toBeLessThanOrEqual(1);
    }
  });

  it("charges the product's cost per unit of scope, not its sticker price", () => {
    const full = compareBuildBuy({ ...base, buyCoverage: 100 });
    const part = compareBuildBuy({ ...base, buyCoverage: 50 });
    const buyFull = full.options.find((o) => o.id === "buy")!;
    const buyPart = part.options.find((o) => o.id === "buy")!;
    expect(buyFull.costPerScope).toBe(buyFull.total);
    expect(buyPart.costPerScope).toBeGreaterThan(buyPart.total);
    expect(buyPart.costPerScope).toBeCloseTo(buyPart.total * 2, -1);
  });

  it("costs more to hire more engineers", () => {
    const one = compareBuildBuy({ ...base, teamSize: 1 });
    const three = compareBuildBuy({ ...base, teamSize: 3 });
    const hire = (r: typeof one) => r.options.find((o) => o.id === "hire")!.total;
    expect(hire(three)).toBeGreaterThan(hire(one));
  });

  it("reaches the studio before the team when hiring is slow", () => {
    const result = compareBuildBuy({ ...base, hireMonths: 6, projectMonths: 12 });
    const hire = result.options.find((o) => o.id === "hire")!;
    const studio = result.options.find((o) => o.id === "studio")!;
    expect(hire.monthsToValue).toBeGreaterThan(studio.monthsToValue);
    expect(result.fastest.id).toBe("buy");
  });

  it("finds a break-even month inside the horizon, or none", () => {
    const result = compareBuildBuy(base);
    if (result.breakEvenMonth !== null) {
      expect(result.breakEvenMonth).toBeGreaterThanOrEqual(1);
      expect(result.breakEvenMonth).toBeLessThanOrEqual(base.horizonMonths);
    }
    const free = compareBuildBuy({ ...base, agencyQuote: 0 });
    expect(free.breakEvenMonth).toBeNull();
  });

  it("clamps nonsense inputs instead of returning NaN or a negative cost", () => {
    const result = compareBuildBuy({
      teamSize: -5,
      engineerCost: Number.NaN,
      hireMonths: 999,
      projectMonths: 0,
      agencyQuote: -1,
      managementHours: 999,
      managementRate: -20,
      buyAnnual: -1,
      buySetupMonths: 999,
      buyCoverage: 0,
      horizonMonths: 0,
    });
    for (const option of result.options) {
      expect(Number.isFinite(option.total)).toBe(true);
      expect(option.total).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(option.costPerScope)).toBe(true);
    }
    expect(result.options.find((o) => o.id === "buy")!.coverage).toBeGreaterThan(0);
  });

  it("lists its assumptions and what it leaves out", () => {
    const result = compareBuildBuy(base);
    expect(result.assumptions.length).toBeGreaterThanOrEqual(5);
    expect(result.excluded.length).toBeGreaterThanOrEqual(4);
    expect(result.assumptions.join(" ")).toMatch(/12 months/);
  });

  it("formats dollars without decimals", () => {
    expect(usd(1234.6)).toBe("$1,235");
    expect(usd(0)).toBe("$0");
  });
});