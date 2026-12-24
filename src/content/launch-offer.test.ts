import { describe, expect, it } from "vitest";
import { ladder, ladderPrices, money } from "./ladder";
import {
  activeOffer,
  discounted,
  launchOffer,
  offerEndLabel,
  offerPrice,
} from "./launch-offer";

const during = new Date("2027-01-05T12:00:00Z");

describe("launch offer", () => {
  it("runs only between its dates, both days included", () => {
    expect(activeOffer(new Date("2026-12-23T23:59:59Z"))).toBeNull();
    expect(activeOffer(new Date("2026-12-24T00:00:00Z"))).toBe(launchOffer);
    expect(activeOffer(new Date("2027-01-24T23:59:59Z"))).toBe(launchOffer);
    expect(activeOffer(new Date("2027-01-25T00:00:00Z"))).toBeNull();
  });

  it("is thirty percent, with a readable end date", () => {
    expect(launchOffer.percent).toBe(30);
    expect(offerEndLabel()).toBe("24 January 2027");
  });

  it("computes each paid rung from the published ladder", () => {
    for (const rung of ladder) {
      const price = offerPrice(rung.id, during);
      if (rung.id === "read") {
        expect(price).toBeNull();
        continue;
      }
      expect(price?.original).toBe(rung.price);
      expect(price?.offer).not.toBe(rung.price);
    }
    expect(offerPrice("session", during)?.offer).toBe(
      money(discounted(ladderPrices.session)),
    );
    expect(offerPrice("session", during)?.offer).toBe("$280");
  });

  it("takes the percentage off both ends of a band", () => {
    expect(offerPrice("close", during)?.offer).toBe("$12,600 to $66,500");
    expect(offerPrice("standing", during)?.offer).toBe("$630 to $4,200 per month");
  });

  it("returns nothing outside the dates or for an unknown rung", () => {
    expect(offerPrice("check", new Date("2027-03-01T00:00:00Z"))).toBeNull();
    expect(offerPrice("nonsense", during)).toBeNull();
  });

  it("states its terms without scarcity language", () => {
    const text = [launchOffer.headline, ...launchOffer.terms].join(" ");
    expect(text).not.toMatch(/hurry|last chance|only \d+ left|limited|ends soon/i);
    expect(launchOffer.terms).toHaveLength(3);
  });
});

import { offerText } from "./launch-offer";
import { describe as d2, expect as e2, it as i2 } from "vitest";

d2("offerText", () => {
  const during = new Date("2027-01-02T12:00:00Z");
  i2("reduces every amount in a price string while the offer runs", () => {
    e2(offerText("$1,500", during)).toBe("$1,050");
    e2(offerText("$18,000 to $95,000", during)).toBe("$12,600 to $66,500");
    e2(offerText("$2,000 per month", during)).toBe("$1,400 per month");
  });
  i2("leaves the free Read and expired offers alone", () => {
    e2(offerText("Free", during)).toBeNull();
    e2(offerText("$1,500", new Date("2027-03-01T00:00:00Z"))).toBeNull();
    e2(offerText("$1,500", new Date("2026-12-01T00:00:00Z"))).toBeNull();
  });
});
