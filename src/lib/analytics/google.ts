/**
 * Fire one Google Ads conversion event.
 *
 * The event is queued on `dataLayer` through the inline `gtag` defined by
 * `GoogleTag`, so it is not lost if the external library has not loaded yet.
 * Returns false when the tag is not configured, so the caller can report the
 * state honestly instead of assuming a conversion was sent.
 */

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

export function trackAdsConversion(): boolean {
  const tagId = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID;
  const label = process.env.NEXT_PUBLIC_GOOGLE_ADS_LABEL;
  if (!tagId || !label || typeof window === "undefined") return false;

  const send: Gtag =
    window.gtag ??
    ((...args) => {
      window.dataLayer = window.dataLayer ?? [];
      window.dataLayer.push(args);
    });

  send("event", "conversion", {
    send_to: `${tagId}/${label}`,
  });
  return true;
}