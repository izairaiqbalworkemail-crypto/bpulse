import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import { BreadcrumbJsonLd, FAQPageJsonLd, ServiceJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { Desk } from "@/components/conversation/Desk";
import { EngageHero } from "@/components/pulse/pricing2/engagement";
import { Closing, NoScriptLayout, Questions, Split, cx } from "@/components/pulse/pricing2/parts";
import { Reveal } from "@/components/pulse/pricing2/client";
import p from "@/components/pulse/pricing2/p2.module.css";
import { NoteToLetter } from "@/components/pulse/engage2/art";
import { StickyBar } from "@/components/pulse/engage2/client";
import { Block, Fit, Letter, Page, Rail } from "@/components/pulse/engage2/parts";
import s from "@/components/pulse/engage2/e2.module.css";
import { ladder } from "@/content/ladder";
import { offer } from "@/content/offer";
import { readAfter, readOffer, readSpecimen, readStart, readWhy } from "@/content/read";
import { metadataFor, seoCopy } from "@/content/seo-copy";

export const metadata: Metadata = metadataFor("/read");

const row = ladder.find((item) => item.id === "read")!;
const copy = seoCopy["/read"];
const action = { href: readStart.href, label: "Get a free project review" };

const questions = [
  ...(copy.faq ?? []).map((item) => ({ q: item.question, a: item.answer })),
  { q: readWhy.heading.replace(/\.$/, "?").replace(/^Why it is/, "Why is it"), a: `${readWhy.body} ${readWhy.next}` },
];

export default function ReadLandingPage() {
  return (
    <Page>
      <BreadcrumbJsonLd
        items={[
          { name: "Pricing", url: canonicalUrl("/pricing") },
          { name: "Free project review", url: canonicalUrl("/read") },
        ]}
      />
      <ServiceJsonLd
        name={offer.read.name}
        description={offer.read.description}
        price={0}
        path="/read"
        serviceType="Written review of a software project"
      />
      {copy.faq ? <FAQPageJsonLd items={copy.faq} /> : null}
      <NoScriptLayout />

      <EngageHero
        name={row.name}
        backHref="/pricing"
        tone="blue"
        title={
          <>
            A free written <em>project review.</em>
          </>
        }
        line={copy.intro}
        price={row.price}
        meter={row.meter}
        credit={row.credit}
        action={action}
      >
        <NoteToLetter />
      </EngageHero>

      <section className={cx(p.band, p.bandMist)} aria-labelledby="exchange-heading">
        <Reveal className="bp-shell">
          <div className={cx(p.head, p.rise)}>
            <h2 id="exchange-heading" className={p.h2}>
              You write. <em>We write back.</em>
            </h2>
            <p className={p.sub}>{readOffer.idea}</p>
          </div>
          <div className={cx(s.exchange, p.rise)}>
            <div id="start" className={s.exchangeSide}>
              <p className={s.sideLabel}>
                <b aria-hidden="true">1</b>
                Your note
              </p>
              <div id="intake" className={cx("bpe-desk bpe-desk-ring", s.formCard)} style={{ scrollMarginTop: 96 }}>
                <Desk scriptId="read" ending="read" />
              </div>
            </div>
            <div id="sample" className={s.exchangeSide}>
              <p className={s.sideLabel}>
                <b aria-hidden="true">2</b>
                Our reply
                <span className={s.stamp}>Sample</span>
              </p>
              <Letter doc={readSpecimen} />
            </div>
          </div>
        </Reveal>
      </section>

      <Block
        id="after"
        title={
          <>
            One reply. <em>Then we stop.</em>
          </>
        }
        line="Nothing to buy, and nobody chases you afterwards."
      >
        <Rail steps={readAfter.steps} pledge={{ lead: readAfter.heading, body: readAfter.pledge }} />
      </Block>

      <Block id="fit" title="Is it for you?">
        <Fit
          cards={[
            { title: "What it is", body: readOffer.what, tone: "mint", kind: "yes" },
            { title: "Who it is for", body: readOffer.who },
            { title: "What it is not", body: readOffer.not, tone: "coral", kind: "no" },
          ]}
        />
      </Block>

      <Split id="questions" title="Before you send it">
        <Questions items={questions} />
      </Split>

      <Closing
        id="read-close"
        title={readOffer.heading}
        href={action.href}
        label={action.label}
      />
      <StickyBar href={action.href} label="Start" note={`${row.price} · ${row.meter}`} />
    </Page>
  );
}
