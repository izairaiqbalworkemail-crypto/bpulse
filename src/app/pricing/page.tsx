import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";
import { InView } from "@/components/pulse/InView";
import { PricingExplorer } from "@/components/pulse/engage/PricingExplorer";
import { Arrow, Head, InOut, Questions, Run } from "@/components/pulse/engage/parts";
import { afterCopy } from "@/content/home";
import { ladder } from "@/content/ladder";
import {
  pricingExcluded,
  pricingIncluded,
  pricingPay,
  pricingQuestions,
  pricingRule,
  pricingStart,
} from "@/content/pricing";
import { pageFrame } from "@/content/platform";
import { secondChairTiers } from "@/content/second-chair";

export const metadata: Metadata = buildMetadata({
  title: "Pricing",
  description: pageFrame.pricing,
  path: "/pricing",
});

const after = ladder.find((row) => row.id === "standing")!;

export default function PricingPage() {
  return (
    <div className="bp-page bpe">
      <TrackOnMount event="pricing.viewed" props={{ surface: "pricing" }} />

      <PricingExplorer>
        <div className="bpe-pr-say">
          <h1 id="pricing-heading" className="bp-page-title bpe-pr-title">
            Plan your <em>engineering budget.</em>
          </h1>
          <p className="bp-lede">{pageFrame.pricing}</p>
        </div>
      </PricingExplorer>

      <div className="bp-under-cloud">
        <section className="bpe-sec bp-sheet bp-sheet-white" aria-labelledby="tiers-heading">
          <div className="bp-shell">
            <div className="bp-head-row">
              <Head
                label={after.name}
                id="tiers-heading"
                title={after.body}
                lede={`${afterCopy.heading} ${afterCopy.cancel}`}
              />
              <Link href={after.href} className="bp-link">
                {afterCopy.open}
              </Link>
            </div>
            <ul className="bpe-tiers">
              {secondChairTiers.map((tier, index) => (
                <InView as="li" key={tier.id} className="bpe-tier" delay={index * 50}>
                  <h3 className="bpe-tier-name">{tier.name}</h3>
                  <p className="bpe-tier-price">{tier.price}</p>
                  <p className="bpe-tier-meter">{tier.meter}</p>
                  <p className="bpe-tier-body">{tier.body}</p>
                </InView>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="bp-under-white">
        <section className="bpe-sec bp-sheet bp-sheet-mist" aria-labelledby="rule-heading">
          <div className="bp-shell bpe-pr-rule">
            <h2 id="rule-heading" className="bpe-pr-rule-text">
              {pricingRule.statement}
            </h2>
            <ul className="bpe-pr-rule-why">
              {pricingRule.why.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="bp-under-mist">
        <section className="bpe-sec bp-sheet bp-sheet-white" aria-labelledby="included-heading">
          <div className="bp-shell">
            <Head id="included-heading" title="What the price already holds" />
            <InOut
              inLabel="Included in every project"
              inLines={pricingIncluded.items}
              note={pricingIncluded.note}
              outLabel="What we do not do"
              outLines={pricingExcluded}
            />
          </div>
        </section>
      </div>

      <section className="bpe-sec bpe-white bpe-flush" aria-labelledby="pay-heading">
        <div className="bp-shell">
          <Head id="pay-heading" title="Reserve first. Pay once we confirm." lede={pricingPay.note} />
          <Run steps={pricingPay.steps.map((title) => ({ title }))} />
        </div>
      </section>

      <section className="bpe-sec bpe-white bpe-flush" aria-labelledby="questions-heading">
        <div className="bp-shell">
          <Head id="questions-heading" title="Questions about the money" />
          <Questions items={pricingQuestions} />
        </div>
      </section>

      <div className="bp-under-white">
        <section className="bpe-cta bp-sheet bp-sheet-ink" aria-labelledby="close-heading">
          <div className="bp-shell bpe-cta-grid">
            <h2 id="close-heading" className="bpe-room-title">
              {pricingStart.line}
            </h2>
            <div className="bpe-actions">
              <Link href={pricingStart.href} className="bp-btn bp-btn-pulse">
                {pricingStart.label}
                <Arrow />
              </Link>
              <Link href="/start" className="bp-btn bp-btn-quiet">
                Start a project
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
