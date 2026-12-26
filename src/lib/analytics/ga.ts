/**
 * Google Analytics 4 helpers for the dedicated Breakthrough Pulse property.
 *
 * The measurement id is public by design. Ads conversion ids stay separate
 * and unloaded. Events queue on `dataLayer` so a click during script load
 * is not dropped. Query strings, names, emails and brief text never leave
 * this module.
 */

export const RETIRED_GA_MEASUREMENT_ID = "G-2JPRENKQGL";
export const BPULSE_GA_MEASUREMENT_ID = "G-72T5S875V7";

const MEASUREMENT_ID = /^G-[A-Z0-9]+$/;
const SAFE_TOKEN = /^[a-z0-9][a-z0-9._-]{0,79}$/i;
const CAREERS_INTAKE = new Set(["careers", "diagnostic"]);

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

export type GaEventName =
  | "page_view"
  | "generate_lead"
  | "project_request"
  | "tool_complete"
  | "product_click";

export function gaMeasurementId(
  value: string | undefined = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
): string | null {
  const id = value?.trim() ?? "";
  if (!id || id === RETIRED_GA_MEASUREMENT_ID) return null;
  if (!MEASUREMENT_ID.test(id)) return null;
  return id;
}

export function publicPagePath(pathname: string): string | null {
  if (!pathname.startsWith("/")) return null;
  const path = pathname.split("?")[0]?.split("#")[0] ?? "";
  if (!path.startsWith("/") || path.length > 180) return null;
  if (/[@\s]/.test(path)) return null;
  return path;
}

export function publicProductId(value: string): string | null {
  try {
    const host = value.includes("://") ? new URL(value).hostname : value;
    if (host === "relay.bpulse.dev") return "relay";
    if (host === "clipdesk.bpulse.dev") return "clipdesk";
  } catch {
    return null;
  }
  return SAFE_TOKEN.test(value) ? value : null;
}

export function isProjectIntake(kind: string | null | undefined): boolean {
  if (!kind) return true;
  return !CAREERS_INTAKE.has(kind);
}

export function sanitizeGaPage(pathname?: string): string | null {
  const currentPath =
    typeof window === "undefined" ? "" : window.location?.pathname ?? "";
  const path = publicPagePath(pathname ?? currentPath);
  const send = gtagFn();
  if (!path || !send || typeof window === "undefined") return path;
  send("set", {
    page_location: `${window.location.origin}${path}`,
    page_path: path,
  });
  return path;
}

function gtagFn(): Gtag | null {
  if (typeof window === "undefined") return null;
  if (!gaMeasurementId()) return null;
  window.dataLayer = window.dataLayer ?? [];
  if (typeof window.gtag !== "function") {
    window.gtag = (...args: unknown[]) => {
      window.dataLayer?.push(args);
    };
  }
  return window.gtag;
}

function safeParam(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const safe = value.trim();
  if (!safe || safe.length > 80) return undefined;
  if (/@/.test(safe)) return undefined;
  if (!SAFE_TOKEN.test(safe) && !safe.startsWith("/")) return undefined;
  return safe;
}

let lastPagePath: string | null = null;

export function trackGaPageView(pathname: string): boolean {
  const path = sanitizeGaPage(pathname);
  const send = gtagFn();
  if (!path || !send) return false;
  if (lastPagePath === path) return false;
  lastPagePath = path;

  const location =
    typeof window === "undefined" ? path : `${window.location.origin}${path}`;

  send("event", "page_view", {
    page_path: path,
    page_location: location,
    page_title: typeof document === "undefined" ? undefined : document.title.slice(0, 120),
    send_to: gaMeasurementId(),
  });
  return true;
}

export function trackGaEvent(
  name: Exclude<GaEventName, "page_view">,
  params?: Record<string, string | undefined>,
): boolean {
  sanitizeGaPage();
  const send = gtagFn();
  const id = gaMeasurementId();
  if (!send || !id) return false;

  const payload: Record<string, string> = { send_to: id };
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (!/^[a-z_]+$/.test(key)) continue;
      const safe = safeParam(value);
      if (safe) payload[key] = safe;
    }
  }

  send("event", name, payload);
  return true;
}

export function trackGaLead(kind?: string | null): boolean {
  if (!isProjectIntake(kind)) return false;
  const intake = kind ? safeParam(kind) : undefined;
  const lead = trackGaEvent("generate_lead", { intake });
  const project = trackGaEvent("project_request", { intake });
  return lead && project;
}

export function trackGaToolComplete(tool: string, result?: string): boolean {
  return trackGaEvent("tool_complete", { tool, result });
}

export function trackGaProductClick(href: string): boolean {
  const product = publicProductId(href);
  if (!product) return false;
  return trackGaEvent("product_click", { product });
}

/** Test-only: reset the in-memory page-view guard. */
export function resetGaPageViewGuard(): void {
  lastPagePath = null;
}
