import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { FAQPageJsonLd, WebApplicationJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { Trail } from "@/components/Trail";
import { BuildBuyCalculator } from "@/components/tools/BuildBuyCalculator";
import styles from "./page.module.css";

export const metadata: Metadata = metadataFor("/tools/build-vs-buy");

const copy = seoCopy["/tools/build-vs-buy"];

export default function BuildBuyPage() {
  return (
    <div className="bp-page">
      <header className={`bp-shell ${styles.head}`}>
        <Trail items={[{ name: "Build vs buy" }]} path="/tools/build-vs-buy" />
        <p className="bp-label">Free tool</p>
        <h1 className={styles.title}>{copy.h1}</h1>
        <p className={styles.lede}>{copy.intro}</p>
      </header>

      <section className={`bp-shell ${styles.bench}`} aria-label="The comparison">
        <BuildBuyCalculator />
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
            <Link href="/first-slice">See what a first release includes</Link> — one working
            feature in production in two weeks, at a fixed price.
          </li>
          <li>
            <Link href="/how-it-works">How a fixed-scope engagement runs</Link> — the stages,
            who you talk to, and what is written before any code.
          </li>
          <li>
            <Link href="/guides/mvp-cost">How much an MVP costs</Link> — what moves the number
            and what does not.
          </li>
          <li>
            <Link href="/read">Get a free written read</Link> — describe what is stuck and get
            a reply in one business day.
          </li>
        </ul>
      </section>

      <WebPageJsonLd name={copy.h1} description={copy.description} path="/tools/build-vs-buy" />
      <WebApplicationJsonLd
        slug="build-vs-buy"
        name="Build vs buy"
        description={copy.description}
        path="/tools/build-vs-buy"
      />
      {copy.faq?.length ? (
        <FAQPageJsonLd
          items={copy.faq.map((item) => ({
            question: item.question,
            answer: item.answer,
          }))}
        />
      ) : null}
    </div>
  );
}