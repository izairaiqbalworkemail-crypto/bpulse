import "@/app/pulse-start.css";
import type { Metadata } from "next";
import { resolveOrigin } from "@/lib/intake/origin";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { FAQPageJsonLd } from "@/lib/JsonLd";
import { StartPage } from "@/components/pulse/start2/StartPage";
import styles from "./faq.module.css";

export const metadata: Metadata = metadataFor("/start");

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** ?project=, ?person=, ?capability= and ?mission= name where the visitor came from. */
export default async function StartRoute({ searchParams }: Props) {
  const faq = seoCopy["/start"].faq ?? [];
  return (
    <>
      <StartPage referral={resolveOrigin(await searchParams)} />
      <section
        className={`bp-shell ${styles.faq}`}
        aria-labelledby="start-questions"
      >
        <h2 id="start-questions" className={styles.h2}>
          Questions about starting
        </h2>
        {faq.map((item) => (
          <div key={item.question} className={styles.qa}>
            <h3 className={styles.q}>{item.question}</h3>
            <p className={styles.a}>{item.answer}</p>
          </div>
        ))}
      </section>
      <FAQPageJsonLd items={faq} />
    </>
  );
}