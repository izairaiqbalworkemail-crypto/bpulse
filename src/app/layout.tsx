import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, IBM_Plex_Mono } from "next/font/google";
import { rootMetadata } from "@/lib/seo";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/lib/JsonLd";
import { SiteChrome } from "@/components/SiteChrome";
import { PublicAnalytics } from "@/components/analytics/PublicAnalytics";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { Attribution } from "@/components/analytics/Attribution";
import { gaMeasurementId } from "@/lib/analytics/ga";
import "./globals.css";
import "./pulse.css";
import "./pulse-nav.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

/*
  One modern sans carries the whole platform, headings to interface text.
  Mono is reserved for technical data. (The CSS variable keeps its old name
  so every existing stylesheet picks the new family up.)
*/
const sans = Geist({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = rootMetadata;

const measurementId = gaMeasurementId();
const gaInit = measurementId
  ? [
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
    ].join("")
  : "";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="bg-paper text-quill">
        <OrganizationJsonLd />
        <WebSiteJsonLd />
        {measurementId ? (
          <>
            <Script
              id="ga4-consent-init"
              strategy="beforeInteractive"
              dangerouslySetInnerHTML={{ __html: gaInit }}
            />
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
              strategy="afterInteractive"
            />
          </>
        ) : null}
        <PublicAnalytics />
        <GoogleAnalytics />
        <Attribution />
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
