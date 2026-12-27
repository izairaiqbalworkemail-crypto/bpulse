import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("intake rate limit", () => {
  it("fails closed in production when Redis is not configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.doMock("@/lib/redis", () => ({ getRedis: () => null }));
    const { checkIntakeLimit } = await import("./rate-limit");
    await expect(checkIntakeLimit("203.0.113.10")).resolves.toBe("unavailable");
  });

  it("keeps the in-memory window in local development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.doMock("@/lib/redis", () => ({ getRedis: () => null }));
    const { checkIntakeLimit } = await import("./rate-limit");
    await expect(checkIntakeLimit("dev-ip")).resolves.toBe("ok");
  });
});
