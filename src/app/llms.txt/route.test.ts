import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("llms.txt", () => {
  it("meets the Lighthouse H1 and Markdown-link checks", async () => {
    const response = GET();
    const body = await response.text();

    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(body.length).toBeGreaterThanOrEqual(50);
    expect(body).toMatch(/^\s*#\s+.+/m);
    expect(body).toMatch(/\[.+\]\(.+\)/);
    expect(body).toContain("# Breakthrough Pulse (bpulse)");
    expect(body).toContain("[Home](https://www.bpulse.dev/)");
    expect(body).toContain("[Pricing](https://www.bpulse.dev/pricing)");
    expect(body).not.toMatch(/^- Home: https:\/\//m);
  });
});
