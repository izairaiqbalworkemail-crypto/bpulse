import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { ServiceJsonLd } from "@/lib/JsonLd";
import { Desk } from "@/components/conversation/Desk";
import { InView } from "@/components/pulse/InView";
import { Arrow, Head, OfferTop, Room, Run, Sits } from "@/components/pulse/engage/parts";
import { ladder } from "@/content/ladder";
import { offer } from "@/content/offer";
import { pageFrame } from "@/content/platform";
import { readAfter, readOffer, readSpecimen, readStart, readWhy } from "@/content/read";

export const metadata: Metadata = buildMetadata({
  title: "The Read",
  description: pageFrame.read,
  path: "/read",
});

const row = ladder.find((item) => item.id === "read")!;
const sentence = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();

export default function ReadLandingPage() {
  return (
    <div className="bp-page bpe">
      <ServiceJsonLd
        name={offer.read.name}
        description={offer.read.description}
        price={0}
      />

      <OfferTop
        name={row.name}
        tone="blue"
        title={
          <>
            A real read. <em>No meeting.</em>
          </>
        }
        lede={pageFrame.read}
        price={row.price}
        meter={row.meter}
        credit={row.credit}
        facts={["A real person writes it", "A sentence is enough"]}
      >
        <Link href={readStart.href} className="bp-btn bp-btn-pulse">
          {readStart.label}
          <Arrow />
        </Link>
        <Link href="#sample" className="bp-link">
          See a sample read
        </Link>
      </OfferTop>

      <section className="bpe-sec bpe-tight" aria-label="What the Read is">
        <div className="bp-shell bpe-trio">
          <InView className="bpe-trio-card bpe-trio-in">
            <h2 className="bpe-inout-label">What it is</h2>
            <p>{readOffer.what}</p>
          </InView>
          <InView className="bpe-trio-card" delay={60}>
            <h2 className="bpe-inout-label">Who it is for</h2>
            <p>{readOffer.who}</p>
            <p className="bpe-trio-more">{readOffer.idea}</p>
          </InView>
          <InView className="bpe-trio-card bpe-trio-out" delay={120}>
            <h2 className="bpe-inout-label">What it is not</h2>
            <p>{readOffer.not}</p>
          </InView>
        </div>
      </section>

      <div className="bp-under-cloud">
        <section
          id="sample"
          className="bpe-sec bp-sheet bp-sheet-mist"
          aria-labelledby="sample-heading"
        >
          <div className="bp-shell bpe-split">
            <div className="bpe-split-say">
              <Head
                label={readSpecimen.section}
                id="sample-heading"
                title="A real read, as a sample"
                lede="The same shape as the one you would be sent. The company is redacted and the date is the sample's own."
              />
            </div>
            <article className="bpe-doc">
              <header className="bpe-doc-head">
                <p>
                  <span className="bp-chip bp-chip-mist">Sample</span>
                  <span>prepared {readSpecimen.prepared}</span>
                </p>
                <h3>{readSpecimen.title}</h3>
              </header>
              <section>
                <h4>{sentence(readSpecimen.told.label)}</h4>
                <p className="bpe-doc-lead">{readSpecimen.told.body}</p>
              </section>
              <section>
                <h4>{sentence(readSpecimen.means.label)}</h4>
                <p>{readSpecimen.means.body}</p>
                <p className="bpe-doc-link">
                  <Link href={readSpecimen.means.href} className="bpe-inline">
                    {readSpecimen.means.see}
                  </Link>
                </p>
              </section>
              <section>
                <h4>{sentence(readSpecimen.look.label)}</h4>
                <ol className="bpe-doc-list">
                  {readSpecimen.look.items.map((item, index) => (
                    <li key={item}>
                      <span>{index + 1}</span>
                      {item}
                    </li>
                  ))}
                </ol>
              </section>
              <section className="bpe-doc-limits">
                <h4>{sentence(readSpecimen.not.label)}</h4>
                <p>{readSpecimen.not.body}</p>
              </section>
            </article>
          </div>
        </section>
      </div>

      <div className="bp-under-mist">
        <section className="bpe-sec bp-sheet bp-sheet-white" aria-labelledby="why-heading">
          <div className="bp-shell">
            <Head
              id="why-heading"
              title={readWhy.heading}
              lede={
                <>
                  {readWhy.body} {readWhy.next}
                </>
              }
            />
            <h3 className="bpe-h3">{readAfter.kicker}</h3>
            <Run steps={readAfter.steps.map((title) => ({ title }))} />
            <p className="bpe-callout">
              <b>{readAfter.heading}</b> {readAfter.pledge}
            </p>
          </div>
        </section>
      </div>

      <Room
        under="white"
        title="Send it."
        dek="Five short questions. A written reply in one business day."
        foot={<Sits here="read" />}
      >
        <Desk scriptId="read" ending="read" />
      </Room>
    </div>
  );
}
