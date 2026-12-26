import { describe, expect, it } from "vitest";

import {
  isSubmissionId,
  readDelivery,
  receiptFromRow,
  withDelivery,
} from "./receipt";

describe("enquiry receipt", () => {
  it("accepts a submission UUID and rejects a guess", () => {
    expect(isSubmissionId("8e3db809-3cd2-40df-ab56-adc1f738ffd1")).toBe(true);
    expect(isSubmissionId("not-a-receipt")).toBe(false);
  });

  it("reads delivery flags without exposing the rest of the payload", () => {
    const payload = withDelivery(
      { email: "hidden@example.com", build: "secret" },
      { studio: true, visitor: false },
    );
    expect(readDelivery(payload)).toEqual({ studio: true, visitor: false });

    const receipt = receiptFromRow({
      id: "8e3db809-3cd2-40df-ab56-adc1f738ffd1",
      createdAt: "2026-12-26T17:00:00.000Z",
      email: "hidden@example.com",
      payload,
    });

    expect(receipt).toEqual({
      ok: true,
      filed: true,
      id: "8e3db809-3cd2-40df-ab56-adc1f738ffd1",
      receivedAt: "2026-12-26T17:00:00.000Z",
      hasVisitorEmail: true,
      studioNotified: true,
      visitorNotified: false,
      kind: null,
    });
    expect(JSON.stringify(receipt)).not.toContain("hidden@example.com");
    expect(JSON.stringify(receipt)).not.toContain("secret");
  });

  it("leaves notification unknown on older rows", () => {
    const receipt = receiptFromRow({
      id: "8e3db809-3cd2-40df-ab56-adc1f738ffd1",
      email: null,
      payload: { build: "kept" },
    });
    expect(receipt.studioNotified).toBeNull();
    expect(receipt.visitorNotified).toBeNull();
    expect(receipt.hasVisitorEmail).toBe(false);
    expect(receipt.kind).toBeNull();
  });

  it("returns the intake kind and still hides the brief", () => {
    const receipt = receiptFromRow({
      id: "8e3db809-3cd2-40df-ab56-adc1f738ffd1",
      type: "contact",
      email: "hidden@example.com",
      payload: { build: "secret" },
    });
    expect(receipt.kind).toBe("contact");
    expect(JSON.stringify(receipt)).not.toContain("hidden@example.com");
    expect(JSON.stringify(receipt)).not.toContain("secret");
  });
});
