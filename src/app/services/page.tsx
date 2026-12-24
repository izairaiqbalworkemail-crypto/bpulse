import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import {
  serviceLines,
  serviceMission,
  serviceProject,
  serviceStart,
} from "@/content/services";
import { capabilities } from "@/content/capabilities";
import { ladder, ladderPrices, money } from "@/content/ladder";
import {
  CollectionPageJsonLd,
  FAQPageJsonLd,
} from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { Trail } from "@/components/Trail";
import styles from "./services.module.css";

export const metadata: Metadata = metadataFor("/services");

const copy = seoCopy["/services"];
const capability = (id: string) => capabilities.find((c) => c.id === id)!;

/** The first four rungs are the way in; the rest are the way to buy more. */
const entry = ladder.filter((r) => ["read", "session", "check", "slice"].includes(r.id));

export default function ServicesPage() {
  return (
    <div className="bp-page">
      <header className={`bp-shell ${styles.head}`}>
        <Trail items={[{ name: "Services" }]} />
        <h1 className={styles.title}>{copy.h1}</h1>
        <p className={styles.lede}>{copy.intro}</p>
      </header>

      <section
        className={`bp-shell ${styles.lines}`}
        aria-label="Service lines"
      >
        {serviceLines.map((line, index) => {
          const rung = serviceStart(line.startsAt);
          return (
            <article key={line.id} id={line.id} className={styles.line}>
              <div className={styles.lineHead}>
                <span className={styles.index} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className={styles.lineTitle}>
                  <h2>{line.name}</h2>
                  <p className={styles.summary}>{line.summary}</p>
                </div>
                <div className={styles.start}>
                  <span className={styles.startLabel}>Starts at</span>
                  <strong className={styles.startPrice}>{rung.price}</strong>
                  <span className={styles.startMeter}>{rung.meter}</span>
                </div>
              </div>

              <div className={styles.lineBody}>
                <p className={styles.involves}>{line.involves}</p>
                <div className={styles.cols}>
                  <div>
                    <h3 className={styles.colTitle}>In scope</h3>
                    <ul className={styles.list}>
                      {line.includes.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className={styles.colTitle}>Not in scope</h3>
                    <p className={styles.body}>{line.notIncluded}</p>
                    <p className={styles.typical}>{line.typical}</p>
                  </div>
                </div>

                <div className={styles.links}>
                  <span className={styles.linksLabel}>Read more</span>
                  {line.capabilityIds.map((id) => (
                    <Link key={id} href={capability(id).href} className={styles.chip}>
                      {capability(id).need}
                    </Link>
                  ))}
                  {line.missionSlugs.map((slug) => (
                    <Link key={slug} href={`/missions/${slug}`} className={styles.chip}>
                      {serviceMission(slug).name}
                    </Link>
                  ))}
                  {line.evidence.map((id) => (
                    <Link key={id} href={`/work/${id}`} className={styles.chipQuiet}>
                      {serviceProject(id).name}
                    </Link>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section className={`bp-shell ${styles.path}`} aria-labelledby="services-path">
        <div className={styles.pathHead}>
          <h2 id="services-path" className={styles.pathTitle}>
            How an engagement starts
          </h2>
          <p className={styles.pathLede}>
            Every line above starts on a published engagement. The first step is
            free, and nothing on it asks for a meeting.
          </p>
        </div>
        <ol className={styles.pathList}>
          {entry.map((rung) => (
            <li key={rung.id}>
              <Link href={rung.href} className={styles.pathRow}>
                <span className={styles.pathName}>{rung.name}</span>
                <span className={styles.pathPrice}>{rung.price}</span>
                <span className={styles.pathMeter}>{rung.meter}</span>
              </Link>
            </li>
          ))}
        </ol>
        <p className={styles.pathNote}>
          A full project is a fixed scope between {money(ladderPrices.closeMin)} and{" "}
          {money(ladderPrices.closeMax)}, agreed in writing before any code.{" "}
          <Link href="/pricing">Every price, in full</Link>.
        </p>
      </section>

      {copy.faq?.length ? (
        <section
          className={`bp-shell ${styles.faq}`}
          aria-labelledby="services-questions"
        >
          <h2 id="services-questions" className={styles.faqTitle}>
            Questions a buyer asks
          </h2>
          <div className={styles.qaList}>
            {copy.faq.map((item) => (
              <div key={item.question} className={styles.qa}>
                <h3 className={styles.q}>{item.question}</h3>
                <p className={styles.a}>{item.answer}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className={`bp-shell ${styles.cta}`}>
        <h2 className={styles.ctaTitle}>Not sure which line fits?</h2>
        <p className={styles.ctaBody}>
          Describe what is stuck and we will write back within one business day
          with what we think is happening and what we would look at first.
        </p>
        <div className={styles.ctaRow}>
          <Link href="/read" className={styles.ctaPrimary}>
            Get my free read
            <span aria-hidden="true">→</span>
          </Link>
          <Link href="/pricing" className={styles.ctaSecondary}>
            See every price
          </Link>
        </div>
      </section>

      <CollectionPageJsonLd
        name={copy.h1}
        description={copy.description}
        path="/services"
        items={serviceLines.map((line) => ({
          name: line.name,
          url: `${canonicalUrl("/services")}#${line.id}`,
          description: line.summary,
        }))}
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