/**
 * First-party analytics consent for GA4. Advertising consent stays denied.
 * The choice is stored only in this browser.
 */

export const GA_CONSENT_KEY = "bp_ga_consent";
export const GA_CONSENT_OPEN_EVENT = "bp-ga-consent-open";

export type GaConsentChoice = "granted" | "denied";

type Gtag = (...args: unknown[]) => void;

function gtag(): Gtag | null {
  if (typeof window === "undefined") return null;
  return typeof window.gtag === "function" ? window.gtag : null;
}

export function readGaConsent(): GaConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(GA_CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function writeGaConsent(choice: GaConsentChoice): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GA_CONSENT_KEY, choice);
  } catch {
    // Private mode can block storage; the in-memory tag update still runs.
  }
}

export function applyGaConsent(choice: GaConsentChoice): void {
  const send = gtag();
  if (!send) return;
  send("consent", "update", {
    analytics_storage: choice,
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
}

export function clearGaCookies(): void {
  if (typeof document === "undefined") return;
  const names = document.cookie
    .split(";")
    .map((part) => part.trim().split("=")[0] ?? "")
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
  const hosts = ["", window.location.hostname, `.${window.location.hostname.replace(/^www\./, "")}`];
  for (const name of names) {
    for (const host of hosts) {
      const domain = host ? `; domain=${host}` : "";
      document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
    }
  }
}

export function openGaConsent(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(GA_CONSENT_OPEN_EVENT));
}
