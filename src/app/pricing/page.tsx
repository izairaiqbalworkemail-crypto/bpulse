import type { Metadata } from "next";
import { BreadcrumbJsonLd, FAQPageJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { metadataFor } from "@/content/seo-copy";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";
import { Included, LadderPath, PaySequence, PricingHero, StartPicker } from "@/components/pulse/pricing2/pricing";
import { Closing, NoScriptLayout, Questions, Split, cx } from "@/components/pulse/pricing2/parts";
import styles from "@/components/pulse/pricing2/p2.module.css";
import { pricingIncluded, pricingQuestions, pricingStart } from "@/content/pricing";

export const metadata: Metadata = metadataFor("/pricing");

/* Four questions at most: credit, scope changes, currency and region, and why the price is what it is. */
const questions = [0, 1, 2, 4].flatMap((index) => {
  const item = pricingQuestions[index];
  return item ? [item] : [];
});

export default function PricingPage() {
  return (
    <div className={cx("bp-page", styles.page)}>
      <TrackOnMount event="pricing.viewed" props={{ surface: "pricing" }} />
      <BreadcrumbJsonLd items={[{ name: "Pricing", url: canonicalUrl("/pricing") }]} />
      {/* Only the questions shown on the page are marked up. */}
      <FAQPageJsonLd items={questions.map((item) => ({ question: item.q, answer: item.a }))} />
      <NoScriptLayout />
      <PricingHero />
      <StartPicker />
      <LadderPath />
      <Split id="p2-included" title="Inside every price." line={pricingIncluded.note}>
        <Included />
      </Split>
      <PaySequence />
      <Split id="p2-questions" title="Questions about the money">
        <Questions items={questions} />
      </Split>
      <Closing
        id="p2-close"
        title="Not sure which? Start free."
        href={pricingStart.href}
        label={pricingStart.label}
      />
    </div>
  );
}
