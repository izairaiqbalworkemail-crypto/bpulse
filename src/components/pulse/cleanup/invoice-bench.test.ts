import { describe, expect, it } from "vitest";
import { measureInvoice } from "./invoice-bench";
import sample from "@/app/vibe-code-cleanup/invoice-review.json";

describe("invoice test bench", () => {
  it("reproduces the two browser captures", () => {
    const { paid, original, repaired } = measureInvoice(20);
    const dollars = (cents: number) => "$" + (cents / 100).toFixed(2);
    expect(dollars(paid)).toBe(sample.before.checkout);
    expect(dollars(original)).toBe(sample.before.invoice);
    expect(dollars(repaired)).toBe(sample.after.invoice);
    expect(dollars(original - paid)).toBe(sample.before.balance);
    expect(dollars(repaired - paid)).toBe(sample.after.balance);
  });

  it("keeps the paid balance at zero at every fader position", () => {
    for (let discount=0;discount<=120;discount++) {
      const { paid, original, repaired } = measureInvoice(discount);
      expect(original - paid).toBe(10 * discount);
      expect(repaired).toBe((120 - discount) * 110);
    }
  });
});
