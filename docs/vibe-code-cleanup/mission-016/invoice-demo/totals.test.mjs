import test from "node:test";
import assert from "node:assert/strict";
import { orderTotal } from "./totals.mjs";
import { invoiceTotal } from "./invoice.mjs";

for (const [name, price, discount, expected] of [
  ["Full price", 12000, 0, 13200],
  ["$20 discount", 12000, 2000, 11000],
  ["Full discount", 12000, 12000, 0],
  ["Half-cent rounding", 1005, 0, 1106],
]) {
  test(name, () => {
    assert.equal(orderTotal({ price, discount }), expected);
    assert.equal(invoiceTotal({ price, discount }), expected);
  });
}
