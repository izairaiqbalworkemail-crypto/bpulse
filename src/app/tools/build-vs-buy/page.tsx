import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { FAQPageJsonLd, WebApplicationJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { BuildBuyCalculator } from "@/components/tools/BuildBuyCalculator";
import { ToolPage } from "@/components/tools/ToolPage";
import s from "@/components/tools/studio.module.css";

export const metadata: Metadata = metadataFor("/tools/build-vs-buy");

const copy = seoCopy["/tools/build-vs-buy"];

export default function BuildBuyPage() {
  return (
    <ToolPage
      trail="Build vs buy"
      path="/tools/build-vs-buy"
      kicker="Free tool"
      title={
        <>
          Build versus buy, with <em>your own numbers</em>
        </>
      }
      lede={copy.intro}
    >
      <BuildBuyCalculator />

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
            <Link href="/first-slice">See what a first release includes</Link> — one working
            feature in production in two weeks, at a fixed price.
          </li>
          <li>
            <Link href="/how-it-works">How a fixed-scope engagement runs</Link> — the stages,
            who you talk to, and what is written before any code.
          </li>
          <li>
            <Link href="/guides/build-or-buy-software">See a three-year cost comparison</Link> for a
            repair business choosing scheduling software.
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
    </ToolPage>
  );
}
