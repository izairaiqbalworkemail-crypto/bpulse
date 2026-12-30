import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { ladder } from "@/content/ladder";
import { FAQPageJsonLd, WebApplicationJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { MvpCostEstimator } from "@/components/tools/MvpCostEstimator";
import { ToolPage } from "@/components/tools/ToolPage";
import s from "@/components/tools/studio.module.css";

export const metadata: Metadata = metadataFor("/tools/mvp-cost");

const copy = seoCopy["/tools/mvp-cost"];

export default function MvpCostPage() {
  return (
    <ToolPage
      trail="MVP cost calculator"
      path="/tools/mvp-cost"
      kicker="Free tool"
      title={
        <>
          MVP cost <em>calculator</em>
        </>
      }
      lede={copy.intro}
    >
      <MvpCostEstimator />

      <section className={`bp-shell ${s.section}`} aria-labelledby="prices">
        <h2 id="prices" className={s.h2}>
          The published prices behind the estimate
        </h2>
        <ul className={s.prices}>
          {ladder.map((rung) => (
            <li key={rung.id} className={s.priceRow}>
              <span className={s.priceName}>{rung.name}</span>
              <span className={s.priceValue}>{rung.price}</span>
              <span className={s.priceMeter}>{rung.meter}</span>
            </li>
          ))}
        </ul>
        <p className={s.note}>
          Every price is published at <Link href="/pricing">/pricing</Link> and is the same for
          every client.
        </p>
      </section>

      <section className={`bp-shell ${s.section}`} aria-labelledby="questions">
        <h2 id="questions" className={s.h2}>
          Questions this calculator answers
        </h2>
        {copy.faq?.map((item) => (
          <div key={item.question} className={s.qa}>
            <h3 className={s.q}>{item.question}</h3>
            <p className={s.a}>{item.answer}</p>
          </div>
        ))}
      </section>

      <section className={`bp-shell ${s.section}`} aria-labelledby="next">
        <h2 id="next" className={s.h2}>
          Where to go from here
        </h2>
        <ul className={s.links}>
          <li>
            <Link href="/read">Get a free written read of what is stuck</Link> — one business day,
            nothing sent without your say-so.
          </li>
          <li>
            <Link href="/first-slice">See what a first release includes</Link> — one working
            feature in production in two weeks.
          </li>
          <li>
            <Link href="/check">Read a codebase before you rebuild it</Link> — a five-day audit
            with a written verdict.
          </li>
          <li>
            <Link href="/guides/mvp-cost">Read how much an MVP costs</Link> — what moves the
            number and what does not.
          </li>
          <li>
            <Link href="/tools/build-vs-buy">Compare building, hiring a studio and buying</Link>{" "}
            — the same scope, three routes, your own numbers.
          </li>
        </ul>
      </section>

      <WebPageJsonLd name={copy.title} description={copy.description} path="/tools/mvp-cost" />
      <WebApplicationJsonLd
        slug="mvp-cost"
        name="MVP cost calculator"
        description={copy.description}
        path="/tools/mvp-cost"
      />
      {copy.faq ? <FAQPageJsonLd items={copy.faq} /> : null}
    </ToolPage>
  );
}
