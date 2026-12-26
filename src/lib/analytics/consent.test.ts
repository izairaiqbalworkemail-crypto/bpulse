import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyGaConsent,
  GA_CONSENT_KEY,
  readGaConsent,
  writeGaConsent,
} from "./consent";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GA analytics consent", () => {
  it("stores accept and reject without granting advertising consent", () => {
    const store = new Map<string, string>();
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
      },
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });

    writeGaConsent("granted");
    expect(readGaConsent()).toBe("granted");
    expect(store.get(GA_CONSENT_KEY)).toBe("granted");
    applyGaConsent("granted");
    expect(calls[0]).toEqual([
      "consent",
      "update",
      {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      },
    ]);

    writeGaConsent("denied");
    applyGaConsent("denied");
    expect(readGaConsent()).toBe("denied");
    expect(calls[1]?.[2]).toMatchObject({
      analytics_storage: "denied",
      ad_storage: "denied",
    });
  });
});
