import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { ladder } from "@/content/ladder";
import { FAQPageJsonLd, WebApplicationJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { Trail } from "@/components/Trail";
import { MvpCostEstimator } from "@/components/tools/MvpCostEstimator";
import styles from "./page.module.css";

export const metadata: Metadata = metadataFor("/tools/mvp-cost");

const copy = seoCopy["/tools/mvp-cost"];

export default function MvpCostPage() {
  return (
    <div className="bp-page">
      <header className={`bp-shell ${styles.head}`}>
        <Trail items={[{ name: "MVP cost calculator" }]} path="/tools/mvp-cost" />
        <p className="bp-label">Free tool</p>
        <h1 className={styles.title}>{copy.h1}</h1>
        <p className={styles.lede}>{copy.intro}</p>
      </header>

      <section className={`bp-shell ${styles.bench}`} aria-label="The calculator">
        <MvpCostEstimator />
      </section>

      <section className={`bp-shell ${styles.prices}`} aria-labelledby="prices">
        <h2 id="prices" className={styles.h2}>
          The published prices behind the estimate
        </h2>
        <ul className={styles.priceList}>
          {ladder.map((rung) => (
            <li key={rung.id}>
              <span className={styles.priceName}>{rung.name}</span>
              <span className={styles.priceValue}>{rung.price}</span>
              <span className={styles.priceMeter}>{rung.meter}</span>
            </li>
          ))}
        </ul>
        <p className={styles.note}>
          Every price is published at <Link href="/pricing">/pricing</Link> and is the same for
          every client.
        </p>
      </section>

      <section className={`bp-shell ${styles.faq}`} aria-labelledby="questions">
        <h2 id="questions" className={styles.h2}>
          Questions this calculator answers
        </h2>
        {copy.faq?.map((item) => (
          <div key={item.question} className={styles.qa}>
            <h3 className={styles.q}>{item.question}</h3>
            <p className={styles.a}>{item.answer}</p>
          </div>
        ))}
      </section>

      <section className={`bp-shell ${styles.next}`} aria-labelledby="next">
        <h2 id="next" className={styles.h2}>
          Where to go from here
        </h2>
        <ul className={styles.links}>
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
    </div>
  );
}