"use client";

import { cleanAnalyticsProps, type AnalyticsEvent } from "@/lib/analytics/events";
import { trackGaToolComplete } from "@/lib/analytics/ga";
import { isPublicAnalyticsPath } from "@/lib/analytics/paths";

type Payload = Record<string, string | number | boolean | null | undefined>;

type UmamiLike = {
  track: (event: string, data?: Record<string, string | number | boolean>) => void;
};

declare global {
  interface Window {
    umami?: UmamiLike;
  }
}

type Queued = { event: AnalyticsEvent; data: ReturnType<typeof cleanAnalyticsProps> };

/**
 * Umami defines `window.umami` only when its script finishes loading, and the
 * script is `afterInteractive`. A page event fired during hydration therefore
 * used to be dropped: the script loaded, `track` existed a moment later, and
 * nothing was ever sent. Queue until the script is ready.
 */
const pending: Queued[] = [];
let retry: ReturnType<typeof setTimeout> | undefined;

function deliver(): boolean {
  const umami = typeof window === "undefined" ? undefined : window.umami;
  if (!umami || typeof umami.track !== "function") return false;
  for (const item of pending.splice(0)) umami.track(item.event, item.data);
  return true;
}

function schedule() {
  if (retry !== undefined) return;
  const started = Date.now();
  const attempt = () => {
    retry = undefined;
    if (deliver()) return;
    if (Date.now() - started > 20_000) return;
    retry = setTimeout(attempt, 400);
  };
  retry = setTimeout(attempt, 200);
}

export function track(event: AnalyticsEvent, props?: Payload): void {
  if (typeof window === "undefined") return;
  if (!isPublicAnalyticsPath(window.location.pathname)) return;

  const data = cleanAnalyticsProps(event, props);
  if (event === "tool.completed" && typeof data.tool === "string") {
    trackGaToolComplete(data.tool, typeof data.result === "string" ? data.result : undefined);
  }

  if (process.env.NEXT_PUBLIC_ANALYTICS_DISABLED === "1") return;

  pending.push({ event, data });
  if (deliver()) return;
  schedule();
}