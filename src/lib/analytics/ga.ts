import { isPublicAnalyticsPath, privateAnalyticsPath } from "./paths";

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
  | "product_click"
  | "contact_click";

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
  if (!isPublicAnalyticsPath(path) || /[@\s]/.test(path)) return null;
  return path;
}

export function isGaCollectUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname;
    const googleHost =
      host === "www.google-analytics.com" ||
      host === "analytics.google.com" ||
      host.endsWith(".google-analytics.com") ||
      host.endsWith(".analytics.google.com");
    return googleHost && url.pathname.includes("collect");
  } catch {
    return false;
  }
}

export function stripAnalyticsUrl(value: string): string {
  try {
    const url = new URL(value);
    return isPublicAnalyticsPath(url.pathname) ? `${url.origin}${url.pathname}` : url.origin;
  } catch {
    return value.split("?")[0]?.split("#")[0] ?? value;
  }
}

/** Drop query strings from GA collect `dl` / `dr` fields. */
export function sanitizeGaCollectPayload(raw: string): string {
  return raw.replace(
    /((?:^|[?&\n])(?:dl|dr)=)([^&\n]*)/g,
    (full, prefix: string, encoded: string) => {
      try {
        const decoded = decodeURIComponent(encoded.replace(/\+/g, "%20"));
        if (!/^https?:\/\//i.test(decoded)) return full;
        return `${prefix}${encodeURIComponent(stripAnalyticsUrl(decoded))}`;
      } catch {
        return full;
      }
    },
  );
}

/**
 * Runs before gtag.js. Consent defaults to denied, a stored analytics choice
 * is restored, Ads stay off, and collect hits drop query strings.
 */
export function gaConsentInitScript(measurementId: string): string {
  return [
    "(function(){",
    `var privatePath=${privateAnalyticsPath.toString()};`,
    `var disableKey=${JSON.stringify("ga-disable-" + measurementId)};`,
    "var safePath=function(path){window[disableKey]=privatePath.test(path);return window[disableKey]?'/':path;};",
    "var initialPath=safePath(location.pathname);",
    "var gaCollect=function(value){try{var u=new URL(String(value),location.href);var h=u.hostname;return (h==='www.google-analytics.com'||h==='analytics.google.com'||h.slice(-21)==='.google-analytics.com'||h.slice(-20)==='.analytics.google.com')&&u.pathname.indexOf('collect')!==-1;}catch(e){return false;}};",
    "var strip=function(value){try{var u=new URL(value);return privatePath.test(u.pathname)?u.origin:u.origin+u.pathname;}catch(e){return String(value).split('?')[0].split('#')[0];}};",
    "var clean=function(raw){if(!raw||typeof raw!=='string')return raw;return raw.replace(/((?:^|[?&\\n])(?:dl|dr)=)([^&\\n]*)/g,function(full,prefix,encoded){try{var decoded=decodeURIComponent(String(encoded).replace(/\\+/g,'%20'));if(!/^https?:\\/\\//i.test(decoded))return full;return prefix+encodeURIComponent(strip(decoded));}catch(e){return full;}});};",
    "var cleanUrl=function(value){return gaCollect(value)?clean(String(value)):value;};",
    "if(window.fetch){var origFetch=window.fetch;window.fetch=function(input,init){try{if(typeof input==='string'&&gaCollect(input)){input=cleanUrl(input);if(init&&typeof init.body==='string'){init=Object.assign({},init,{body:clean(init.body)});}}else if(input&&typeof input.url==='string'&&gaCollect(input.url)){var nextUrl=cleanUrl(input.url);input=new Request(nextUrl,input);if(init&&typeof init.body==='string'){init=Object.assign({},init,{body:clean(init.body)});}}}catch(e){}return origFetch.call(this,input,init);};}",
    "if(window.XMLHttpRequest){var open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,url,async,user,password){return open.call(this,method,typeof url==='string'?cleanUrl(url):url,async,user,password);};var send=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(body){if(typeof body==='string'){body=clean(body);}return send.call(this,body);};}",
    "if(navigator.sendBeacon){var beacon=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=function(url,data){var next=cleanUrl(String(url));if(typeof data==='string')data=clean(data);return beacon(next,data);};}",
    "try{var img=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');if(img&&img.set){Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,enumerable:true,get:img.get,set:function(value){img.set.call(this,typeof value==='string'?cleanUrl(value):value);}});}}catch(e){}",
    "var setPage=function(url){if(typeof window.gtag!=='function')return;try{var next=url==null||url===''?new URL(location.href):new URL(String(url),location.href);var path=safePath(next.pathname);window.gtag('set',{page_location:next.origin+path,page_path:path});}catch(e){window[disableKey]=true;}};",
    "var wrap=function(name){var orig=history[name];history[name]=function(state,title,url){setPage(url);var ret=orig.apply(this,arguments);setPage();return ret;};};",
    "wrap('pushState');wrap('replaceState');window.addEventListener('popstate',function(){setPage();});",
    "window.dataLayer=window.dataLayer||[];",
    "window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};",
    "window.gtag('consent','default',{",
    "ad_storage:'denied',",
    "ad_user_data:'denied',",
    "ad_personalization:'denied',",
    "analytics_storage:'denied',",
    "functionality_storage:'denied',",
    "personalization_storage:'denied',",
    "security_storage:'granted',",
    "wait_for_update:500",
    "});",
    "try{if(localStorage.getItem('bp_ga_consent')==='granted'){window.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});}}catch(e){}",
    "window.gtag('set','ads_data_redaction',true);",
    "window.gtag('set','url_passthrough',false);",
    "window.gtag('set',{",
    "page_location:location.origin+initialPath,",
    "page_path:initialPath,",
    "send_page_view:false",
    "});",
    "window.gtag('js',new Date());",
    `window.gtag('config',${JSON.stringify(measurementId)},{`,
    "send_page_view:false,",
    "page_location:location.origin+initialPath,",
    "page_path:initialPath,",
    "allow_google_signals:false,",
    "allow_ad_personalization_signals:false,",
    "restricted_data_processing:true,",
    "debug_mode:/[?&]ga_debug=1(?:&|$)/.test(location.search)",
    "});",
    "})();",
  ].join("");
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
  if (!isPublicAnalyticsPath(window.location?.pathname ?? "") || !gaMeasurementId()) return null;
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

/** Send the current page view again after analytics consent is granted. */
export function replayGaPageView(pathname: string): boolean {
  lastPagePath = null;
  return trackGaPageView(pathname);
}

/** Test-only: reset the in-memory page-view guard. */
export function resetGaPageViewGuard(): void {
  lastPagePath = null;
}
