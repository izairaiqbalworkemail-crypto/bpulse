import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { metadataFor } from "@/content/seo-copy";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";
import { StickyBook } from "@/components/pulse/pricing3/client";
import { book } from "@/components/pulse/pricing3/data";
import {
  CLOSE_ACTION,
  ChairSection,
  CloseSection,
  HERO_ACTION,
  Hero,
  IncludedSection,
  PathSection,
  PaySection,
} from "@/components/pulse/pricing3/sections";
import s from "@/components/pulse/pricing3/p3.module.css";

export const metadata: Metadata = metadataFor("/pricing");

/*
  Without JavaScript nothing can switch or open, so the controls are hidden
  and every ticket, step detail and reveal is laid out in full.
*/
const withoutScripts = `[data-p3-js]{display:none!important}[data-p3-ticket]{grid-area:auto!important;opacity:1!important;visibility:visible!important;transform:none!important}[data-p3-more]{display:grid!important}[data-reveal] *{opacity:1!important;transform:none!important}`;

const watch = [HERO_ACTION, CLOSE_ACTION] as const;
const END = "p3-end";

export default function PricingPage() {
  return (
    <div className={`bp-page ${s.page}`}>
      <BreadcrumbJsonLd items={[{ name: "Pricing", url: canonicalUrl("/pricing") }]} />
      <TrackOnMount event="pricing.viewed" props={{ surface: "pricing" }} />
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>
      <Hero />
      <PathSection />
      <IncludedSection />
      <PaySection />
      <ChairSection />
      <CloseSection end={<span id={END} className={s.end} aria-hidden="true" />} />
      <StickyBook {...book} watch={watch} end={END} />
    </div>
  );
}
