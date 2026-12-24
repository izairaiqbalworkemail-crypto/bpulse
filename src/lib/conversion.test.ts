import { describe, expect, it } from "vitest";
import { claimConversion } from "./conversion";

describe("claimConversion", () => {
  it("allows the first claim and refuses the second", async () => {
    const id = crypto.randomUUID();
    await expect(claimConversion(id)).resolves.toBe(true);
    await expect(claimConversion(id)).resolves.toBe(false);
    await expect(claimConversion(id)).resolves.toBe(false);
  });

  it("keeps separate submissions separate", async () => {
    const one = crypto.randomUUID();
    const two = crypto.randomUUID();
    await expect(claimConversion(one)).resolves.toBe(true);
    await expect(claimConversion(two)).resolves.toBe(true);
  });
});