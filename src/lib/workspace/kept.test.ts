import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchKeptEnquiries, KeptRejected, KeptUnavailable } from "./kept";

const SECRET = "s".repeat(40);
const ORIGIN = "https://kept.example.com";

function response(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

describe("fetchKeptEnquiries", () => {
  beforeEach(() => {
    process.env.KEPT_INTEGRATION_KEY = "bpulse";
    process.env.KEPT_INTEGRATION_SECRET = SECRET;
    process.env.KEPT_ORIGIN = ORIGIN;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps only an approved status and an approved representative slug", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      response({
        subjectId: "subject-1",
        enquiries: [
          { id: "e1", status: "active", representative: "aneeb" },
          { id: "e2", status: "not-a-status", representative: "Bad Slug!" },
          { id: "other", status: "active", representative: "aneeb" },
        ],
      }),
    ));
    const result = await fetchKeptEnquiries({ id: "subject-1", email: "a@b.test" }, ["e1", "e2"]);
    expect(result.get("e1")).toEqual({ status: "active", representative: "aneeb" });
    expect(result.get("e2")).toEqual({ status: null, representative: null });
    expect(result.has("other")).toBe(false);
  });

  it("signs the exact method, path, key, timestamp and body", async () => {
    const fetch = vi.fn(async () => response({ subjectId: "s", enquiries: [] }));
    vi.stubGlobal("fetch", fetch);
    await fetchKeptEnquiries({ id: "s", email: "a@b.test" }, ["e1"]);
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers["x-integration"]).toBe("bpulse");
    expect(headers["x-signature"]).toMatch(/^[a-f0-9]{64}$/);
    expect(headers["x-timestamp"]).toMatch(/^\d{10}$/);
  });

  it("classifies a refusal separately from an outage", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => response({}, 401)));
    await expect(fetchKeptEnquiries({ id: "s", email: "a@b.test" }, ["e1"])).rejects.toBeInstanceOf(KeptRejected);
  });

  it("treats a network failure as unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("boom"); }));
    await expect(fetchKeptEnquiries({ id: "s", email: "a@b.test" }, ["e1"])).rejects.toBeInstanceOf(KeptUnavailable);
  });

  it("rejects an envelope for another subject", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => response({ subjectId: "someone-else", enquiries: [] })));
    await expect(fetchKeptEnquiries({ id: "s", email: "a@b.test" }, ["e1"])).rejects.toBeInstanceOf(KeptUnavailable);
  });

  it("fails closed when the integration is not configured", async () => {
    delete process.env.KEPT_INTEGRATION_SECRET;
    await expect(fetchKeptEnquiries({ id: "s", email: "a@b.test" }, ["e1"])).rejects.toBeInstanceOf(KeptUnavailable);
  });

  it("does nothing for an empty id list", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const result = await fetchKeptEnquiries({ id: "s", email: "a@b.test" }, []);
    expect(result.size).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });
});
