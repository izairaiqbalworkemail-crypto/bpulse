import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { guides } from "@/content/guides";
import { specialists } from "@/content/specialists";
import { brand } from "@/config/brand";
import { BreadcrumbJsonLd, CollectionPageJsonLd } from "@/lib/JsonLd";
import styles from "./guides.module.css";

export const metadata: Metadata = metadataFor("/guides");

const copy = seoCopy["/guides"];

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export default function GuidesPage() {
  return (
    <div className="bp-page">
      <header className={`bp-shell ${styles.index} ${styles.head}`}>
        <p className="bp-label">Guides</p>
        <h1 className={styles.title}>{copy.h1}</h1>
        <p className={styles.lede}>{copy.intro}</p>
      </header>

      <section className={`bp-shell ${styles.index}`} aria-label="All guides">
        <ul className={styles.grid}>
          {guides.map((guide) => {
            const author = specialists.find((person) => person.id === guide.authorId);
            return (
              <li key={guide.slug}>
                <Link href={`/guides/${guide.slug}`} className={styles.card}>
                  <div className={styles.cardInner}>
                    <p className={styles.kicker}>
                      {guide.readingMinutes} min read · {formatDate(guide.updated)}
                    </p>
                    <h2 className={styles.cardTitle}>{guide.title}</h2>
                    <p className={styles.cardDesc}>{guide.description}</p>
                    <p className={styles.meta}>
                      {author ? `${author.name} · ` : ""}
                      {guide.related.label}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: brand.url },
          { name: copy.h1, url: `${brand.url}/guides` },
        ]}
      />
      <CollectionPageJsonLd
        name={copy.title}
        description={copy.description}
        path="/guides"
        items={guides.map((guide) => ({
          name: guide.title,
          url: `/guides/${guide.slug}`,
          description: guide.description,
        }))}
      />
    </div>
  );
}