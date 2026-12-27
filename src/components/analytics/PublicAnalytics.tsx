"use client";

import { useEffect } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics/public";
import { trackGaEvent } from "@/lib/analytics/ga";
import { isPublicAnalyticsPath } from "@/lib/analytics/paths";

const scriptUrl = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL;
const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const analyticsDisabled = process.env.NEXT_PUBLIC_ANALYTICS_DISABLED === "1";

function shouldTrack(pathname: string): boolean {
  return isPublicAnalyticsPath(pathname);
}

export function PublicAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (analyticsDisabled) return;
    if (!pathname || !shouldTrack(pathname)) return;
    track("PAGE", { path: pathname });
  }, [pathname]);

  useEffect(() => {
    if (analyticsDisabled) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href^='mailto:']");
      if (!link) return;
      trackGaEvent("contact_click", { method: "mailto" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  if (analyticsDisabled || !shouldTrack(pathname)) return null;

  const hasUmami = Boolean(scriptUrl && websiteId);
  if (!hasUmami) return null;

  return (
    <Script
      src={scriptUrl}
      data-website-id={websiteId}
      data-auto-track="false"
      strategy="afterInteractive"
    />
  );
}
