"use client";

import { useEffect } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { gaMeasurementId, sanitizeGaPage, trackGaPageView } from "@/lib/analytics/ga";
import { isPublicAnalyticsPath } from "@/lib/analytics/paths";

const measurementId = gaMeasurementId();

/**
 * Site-wide Google Analytics 4 tag.
 *
 * Consent Mode denies advertising storage on every visit. Analytics storage
 * stays denied, so the tag measures without cookies. `page_location` is
 * sanitised before the tag starts, and this component sends one `page_view`
 * per public path. Umami keeps its own `PAGE` event and is not mirrored here.
 */
export function GoogleAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!measurementId || !pathname || !isPublicAnalyticsPath(pathname)) return;
    sanitizeGaPage(pathname);
    trackGaPageView(pathname);
  }, [pathname]);

  if (!measurementId) return null;
  if (pathname && !isPublicAnalyticsPath(pathname)) return null;

  const init = [
    "window.dataLayer=window.dataLayer||[];",
    "window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};",
    "window.gtag('consent','default',{",
    "ad_storage:'denied',",
    "ad_user_data:'denied',",
    "ad_personalization:'denied',",
    "analytics_storage:'denied',",
    "functionality_storage:'denied',",
    "personalization_storage:'denied',",
    "security_storage:'granted'",
    "});",
    "window.gtag('set','ads_data_redaction',true);",
    "window.gtag('set','url_passthrough',false);",
    "window.gtag('set',{",
    "page_location:location.origin+location.pathname,",
    "page_path:location.pathname,",
    "send_page_view:false",
    "});",
    "window.gtag('js',new Date());",
    `window.gtag('config',${JSON.stringify(measurementId)},{`,
    "send_page_view:false,",
    "page_location:location.origin+location.pathname,",
    "page_path:location.pathname,",
    "allow_google_signals:false,",
    "allow_ad_personalization_signals:false,",
    "restricted_data_processing:true",
    "});",
  ].join("");

  return (
    <>
      <Script
        id="ga4-consent-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: init }}
      />
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
        strategy="afterInteractive"
      />
    </>
  );
}
