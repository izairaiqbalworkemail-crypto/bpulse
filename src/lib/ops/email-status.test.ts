import { describe, expect, it } from "vitest";
import { publicEmailReason, publicSendFailure } from "./email-status";

describe("public email status", () => {
  it("returns a short class and never the vendor payload", () => {
    expect(publicEmailReason(null)).toBeNull();
    expect(publicEmailReason("Resend send failed: The bpulse.dev domain is not verified.")).toBe(
      "domain_unverified",
    );
    expect(
      publicEmailReason(
        "Resend send failed: Invalid `to` field. Please use our testing email address instead of domains like `example.com`.",
      ),
    ).toBe("recipient_rejected");
    expect(publicEmailReason("Resend send failed: timeout")).toBe("send_failed");
  });

  it("never returns a vendor payload to the visitor", () => {
    expect(publicSendFailure()).not.toMatch(/resend|notify\.|domain/i);
  });
});
