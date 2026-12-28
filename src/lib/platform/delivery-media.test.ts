import { describe, expect, it } from "vitest";
import { deliveryImage, deliveryLink } from "./delivery-media";

describe("Delivery evidence", () => {
  it("uses only available raster images for screenshots", () => {
    expect(deliveryImage({ status: "available", mimeType: "image/png" })).toBe(
      true
    );
    expect(deliveryImage({ status: "revoked", mimeType: "image/jpeg" })).toBe(
      false
    );
    expect(
      deliveryImage({ status: "quarantined", mimeType: "image/webp" })
    ).toBe(false);
    expect(
      deliveryImage({ status: "available", mimeType: "image/svg+xml" })
    ).toBe(false);
  });

  it("refuses unsafe stored demonstrations and links with embedded credentials", () => {
    expect(deliveryLink("https://example.com/build")).toBe(
      "https://example.com/build"
    );
    for (const value of [
      "http://example.com",
      "javascript:alert(1)",
      "https://user@acme.test",
      "/workspace",
    ]) {
      expect(deliveryLink(value)).toBeNull();
    }
  });
});
