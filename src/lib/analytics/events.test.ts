import { describe, expect, it } from "vitest";
import { cleanAnalyticsProps } from "./events";

describe("analytics props", () => {
  it("keeps only the allow-listed props for the event", () => {
    expect(
      cleanAnalyticsProps("tool.completed", {
        tool: "build-vs-buy",
        result: "studio",
        email: "someone@example.com",
      }),
    ).toEqual({ tool: "build-vs-buy", result: "studio" });
  });

  it("drops personal data even when the key is allow-listed", () => {
    expect(
      cleanAnalyticsProps("contact.started", {
        surface: "a person wrote their address@example.com here",
      }),
    ).toEqual({});
  });

  it("drops long free text and unknown props", () => {
    expect(
      cleanAnalyticsProps("check.started", {
        surface: "x".repeat(121),
        note: "a brief",
      }),
    ).toEqual({});
  });
});