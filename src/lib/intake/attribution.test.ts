import { describe, expect, it } from "vitest";

import { readAttribution } from "./attribution";

function request(cookie?: string) {
  return new Request("https://www.bpulse.dev/api/contact", {
    method: "POST",
    headers: cookie ? { cookie } : undefined,
  });
}

const encoded = (value: unknown) => `bp_ref=${encodeURIComponent(JSON.stringify(value))}`;

describe("readAttribution", () => {
  it("reads the landing path and the referring host", () => {
    const result = readAttribution(request(encoded({ landing: "/check", host: "news.ycombinator.com" })));
    expect(result).toEqual({ landing: "/check", host: "news.ycombinator.com", campaign: null });
  });

  it("ignores an absent cookie", () => {
    expect(readAttribution(request())).toEqual({ landing: null, host: null, campaign: null });
  });

  it("rejects a path that is not a path", () => {
    const result = readAttribution(request(encoded({ landing: "javascript:alert(1)", host: "goodfirms.co" })));
    expect(result.landing).toBeNull();
    expect(result.host).toBe("goodfirms.co");
  });

  it("rejects a host that is not a host", () => {
    const result = readAttribution(request(encoded({ landing: "/pricing", host: "<script>" })));
    expect(result.host).toBeNull();
    expect(result.landing).toBe("/pricing");
  });

  it("survives a malformed cookie", () => {
    expect(readAttribution(request("bp_ref=not-json"))).toEqual({
      landing: null,
      host: null,
      campaign: null,
    });
  });

  it("takes the campaign from the body, clipped", () => {
    const result = readAttribution(request(), "recovery-launch-2026");
    expect(result.campaign).toBe("recovery-launch-2026");
    expect(readAttribution(request(), "x".repeat(500)).campaign).toHaveLength(120);
  });
});