"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gaMeasurementId, sanitizeGaPage, trackGaPageView } from "@/lib/analytics/ga";
import { isPublicAnalyticsPath } from "@/lib/analytics/paths";

const measurementId = gaMeasurementId();

/**
 * Sends one sanitised GA4 `page_view` per public App Router path. The tag
 * itself is initialised in the root layout.
 */
export function GoogleAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!measurementId || !pathname || !isPublicAnalyticsPath(pathname)) return;
    sanitizeGaPage(pathname);
    trackGaPageView(pathname);
  }, [pathname]);

  return null;
}
