"use client";

import { useEffect } from "react";
import { isPublicAnalyticsPath } from "@/lib/analytics/paths";

/**
 * First-party attribution, written once per visit.
 *
 * The intake forms post to /api/contact without any page context, so the
 * server cannot tell which page produced the enquiry or where the visitor came
 * from. This records both in a cookie on first load, and the intake route reads
 * it. No form changes, and no third party.
 *
 * Only the referring host and the landing path are stored — no query string, no
 * personal data. The cookie is first-party, same-site, and expires in 30 days.
 */
const COOKIE = "bp_ref";
const MAX_AGE = 60 * 60 * 24 * 30;

function ownHost(): string {
  return typeof window === "undefined" ? "" : window.location.hostname;
}

export function Attribution() {
  useEffect(() => {
    if (!isPublicAnalyticsPath(window.location.pathname)) return;
    try {
      if (document.cookie.split("; ").some((part) => part.startsWith(`${COOKIE}=`))) return;

      const landing = window.location.pathname.slice(0, 200);
      const referrer = document.referrer ? new URL(document.referrer) : null;
      const external = referrer && referrer.hostname && referrer.hostname !== ownHost();
      const host = external ? referrer.hostname.slice(0, 200) : "";

      // JSON in a cookie needs encoding; keep the shape flat so it is easy to read.
      const value = JSON.stringify({ landing, host });
      document.cookie = `${COOKIE}=${encodeURIComponent(value)}; path=/; max-age=${MAX_AGE}; SameSite=Lax`;
    } catch {
      // Attribution is a nice-to-have. Never let it break a page.
    }
  }, []);

  return null;
}