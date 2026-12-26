import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, IBM_Plex_Mono } from "next/font/google";
import { rootMetadata } from "@/lib/seo";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/lib/JsonLd";
import { SiteChrome } from "@/components/SiteChrome";
import { PublicAnalytics } from "@/components/analytics/PublicAnalytics";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { AnalyticsConsent } from "@/components/analytics/AnalyticsConsent";
import { Attribution } from "@/components/analytics/Attribution";
import { gaConsentInitScript, gaMeasurementId } from "@/lib/analytics/ga";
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
const gaInit = measurementId ? gaConsentInitScript(measurementId) : "";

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
        <AnalyticsConsent />
        <Attribution />
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
