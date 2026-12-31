import { describe, it, expect } from "vitest";
import { quoteTotal, scoreCases, sharedHours } from "./calculations";

describe("guide worksheets", () => {
  it("compares a year of support after one-time work", () => {
    expect(quoteTotal(18000, 2000, 450)).toBe(25400);
    expect(quoteTotal(21000, 0, 250)).toBe(24000);
    expect(quoteTotal(0, 0, 0)).toBe(0);
  });
  it("weights partial answers and handles an empty sample", () => {
    expect(scoreCases(31, 6, 3)).toEqual({ count: 40, score: 85 });
    expect(scoreCases(0, 1, 0)?.score).toBe(50);
    expect(scoreCases(0, 0, 1)?.score).toBe(0);
    expect(scoreCases(0, 0, 0)).toBeNull();
  });
  it("uses the date and the selected cities, independently of the viewer’s clock", () => {
    expect(sharedHours("London", "2027-01-05", 9, 9)).toEqual({
      hours: 3,
      city: "09:00–12:00",
      lahore: "14:00–17:00",
    });
    expect(sharedHours("London", "2027-07-05", 9, 9)).toEqual({
      hours: 4,
      city: "09:00–13:00",
      lahore: "13:00–17:00",
    });
    expect(sharedHours("Berlin", "2027-07-05", 9, 9)?.hours).toBe(5);
    expect(sharedHours("New York", "2027-01-05", 9, 9)?.hours).toBe(0);
    expect(sharedHours("New York", "2027-07-05", 9, 12)?.hours).toBe(2);
    expect(sharedHours("Singapore", "2027-07-05", 9, 9)?.hours).toBe(5);
    expect(sharedHours("Sydney", "2027-01-05", 9, 9)?.hours).toBe(2);
    expect(sharedHours("London", "", 9, 9)).toBeNull();
  });
});
