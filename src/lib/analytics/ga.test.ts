import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BPULSE_GA_MEASUREMENT_ID,
  RETIRED_GA_MEASUREMENT_ID,
  gaMeasurementId,
  isProjectIntake,
  publicPagePath,
  publicProductId,
  resetGaPageViewGuard,
  isGaCollectUrl,
  sanitizeGaCollectPayload,
  stripAnalyticsUrl,
  trackGaEvent,
  trackGaLead,
  trackGaPageView,
  trackGaProductClick,
  gaConsentInitScript,
} from "./ga";

const originalId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

beforeEach(() => {
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = BPULSE_GA_MEASUREMENT_ID;
  resetGaPageViewGuard();
});

afterEach(() => {
  resetGaPageViewGuard();
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = originalId;
  vi.unstubAllGlobals();
});

describe("GA4 measurement id", () => {
  it("accepts the dedicated property and rejects the retired id", () => {
    expect(gaMeasurementId(BPULSE_GA_MEASUREMENT_ID)).toBe(BPULSE_GA_MEASUREMENT_ID);
    expect(gaMeasurementId(RETIRED_GA_MEASUREMENT_ID)).toBeNull();
    expect(gaMeasurementId("AW-123")).toBeNull();
    expect(gaMeasurementId("")).toBeNull();
  });
});

describe("GA4 privacy filters", () => {
  it("blocks private page views, clicks and referrers", () => {
    const gtag = vi.fn();
    vi.stubGlobal("window", { location: { pathname: "/workspace" }, gtag });
    expect(trackGaPageView("/admin/projects/private")).toBe(false);
    expect(trackGaEvent("contact_click")).toBe(false);
    expect(gtag).not.toHaveBeenCalled();
    expect(stripAnalyticsUrl("https://www.bpulse.dev/workspace/private")).toBe("https://www.bpulse.dev");
  });

  it("keeps private routes out of the consent queue across navigation", () => {
    const location = new URL("https://www.bpulse.dev/workspace/verify#private");
    const win = { addEventListener: vi.fn(), dataLayer: [] };
    const history = {
      pushState: (_: unknown, title: string, url: string) => { location.href = new URL(url, location).href; },
      replaceState: vi.fn(),
    };
    runInNewContext(gaConsentInitScript(BPULSE_GA_MEASUREMENT_ID), {
      URL, window: win, location, history, navigator: {},
    });
    const key = "ga-disable-" + BPULSE_GA_MEASUREMENT_ID;
    expect(Reflect.get(win, key)).toBe(true);
    history.pushState(null, "", "/contact");
    expect(Reflect.get(win, key)).toBe(false);
    history.pushState(null, "", "/admin/projects/private");
    expect(Reflect.get(win, key)).toBe(true);
    expect(JSON.stringify(win.dataLayer)).not.toMatch(/workspace|admin|private/);
  });

  it("strips query strings and rejects personal data in the path", () => {
    expect(publicPagePath("/thank-you?id=8e3db809-3cd2-40df-ab56-adc1f738ffd1")).toBe(
      "/thank-you",
    );
    expect(publicPagePath("/contact")).toBe("/contact");
    expect(publicPagePath("/contact?email=hidden@example.com")).toBe("/contact");
    expect(publicPagePath("https://evil.example/contact")).toBeNull();
  });

  it("strips enquiry ids from GA collect payloads", () => {
    const leaked =
      "https://www.google-analytics.com/g/collect?v=2&tid=G-72T5S875V7&en=page_view&dl=" +
      encodeURIComponent("https://www.bpulse.dev/thank-you?id=8e3db809-3cd2-40df-ab56-adc1f738ffd1") +
      "&dr=" +
      encodeURIComponent("https://www.bpulse.dev/contact?way=call");
    expect(isGaCollectUrl(leaked)).toBe(true);
    expect(isGaCollectUrl("https://www.bpulse.dev/thank-you?id=8e3db809-3cd2-40df-ab56-adc1f738ffd1")).toBe(
      false,
    );
    const cleaned = sanitizeGaCollectPayload(leaked);
    expect(cleaned).toContain(encodeURIComponent("https://www.bpulse.dev/thank-you"));
    expect(cleaned).not.toContain("8e3db809");
    expect(cleaned).not.toContain("way%3Dcall");
    expect(stripAnalyticsUrl("https://www.bpulse.dev/thank-you?id=8e3db809-3cd2-40df-ab56-adc1f738ffd1")).toBe(
      "https://www.bpulse.dev/thank-you",
    );
    expect(gaConsentInitScript(BPULSE_GA_MEASUREMENT_ID)).toContain("analytics_storage:'denied'");
    expect(gaConsentInitScript(BPULSE_GA_MEASUREMENT_ID)).toContain("bp_ga_consent");
    expect(gaConsentInitScript(BPULSE_GA_MEASUREMENT_ID)).toContain("wait_for_update:500");
    expect(gaConsentInitScript(BPULSE_GA_MEASUREMENT_ID)).toContain(BPULSE_GA_MEASUREMENT_ID);
    expect(gaConsentInitScript(BPULSE_GA_MEASUREMENT_ID)).not.toContain(RETIRED_GA_MEASUREMENT_ID);
  });

  it("maps product hosts and drops unknown destinations", () => {
    expect(publicProductId("https://relay.bpulse.dev/")).toBe("relay");
    expect(publicProductId("https://clipdesk.bpulse.dev/")).toBe("clipdesk");
    expect(publicProductId("https://example.com/secret")).toBeNull();
  });

  it("treats careers filings as outside project requests", () => {
    expect(isProjectIntake("contact")).toBe(true);
    expect(isProjectIntake("careers")).toBe(false);
  });
});

describe("GA4 event dispatch", () => {
  it("queues a page view without the query string", () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      location: { origin: "https://www.bpulse.dev" },
      dataLayer: [],
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });
    vi.stubGlobal("document", { title: "Contact" });

    expect(trackGaPageView("/thank-you?id=8e3db809-3cd2-40df-ab56-adc1f738ffd1")).toBe(true);
    expect(JSON.stringify(calls)).toContain("/thank-you");
    expect(trackGaPageView("/thank-you")).toBe(false);
    expect(JSON.stringify(calls)).not.toContain("8e3db809");
    expect(calls.some((call) => call[0] === "event" && call[1] === "page_view")).toBe(true);
  });

  it("does not send generate_lead for a careers filing", () => {
    expect(trackGaLead("careers")).toBe(false);
  });

  it("drops email-shaped event params", () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      location: { origin: "https://www.bpulse.dev", pathname: "/products" },
      dataLayer: [],
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });
    expect(trackGaEvent("product_click", { product: "hidden@example.com" })).toBe(true);
    expect(JSON.stringify(calls)).not.toContain("hidden@example.com");
    expect(trackGaProductClick("https://relay.bpulse.dev/")).toBe(true);
  });
});
