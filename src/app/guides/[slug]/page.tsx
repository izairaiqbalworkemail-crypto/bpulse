import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { guideSeo } from "@/content/seo-copy";
import { guides } from "@/content/guides";
import { specialists } from "@/content/specialists";
import { brand } from "@/config/brand";
import { ArticleJsonLd, BreadcrumbJsonLd, FAQPageJsonLd } from "@/lib/JsonLd";
import styles from "../guides.module.css";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);
  if (!guide) return {};
  const copy = guideSeo(guide);
  return buildMetadata({
    title: copy.title,
    description: copy.description,
    path: `/guides/${guide.slug}`,
    image: `/guides/${guide.slug}/opengraph-image`,
    type: "article",
  });
}

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);
  if (!guide) notFound();

  const copy = guideSeo(guide);
  const author = specialists.find((person) => person.id === guide.authorId);
  const path = `/guides/${guide.slug}`;

  return (
    <div className="bp-page">
      <article className={`bp-shell ${styles.article}`}>
        <nav aria-label="Breadcrumb" className={styles.byline}>
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/guides">Guides</Link>
        </nav>

        <p className="bp-label">{guide.readingMinutes} min read</p>
        <h1 className={styles.articleTitle}>{copy.h1}</h1>
        <p className={styles.articleLede}>{copy.intro}</p>

        <p className={styles.byline}>
          {author ? (
            <>
              By{" "}
              <Link href={`/team/${author.id}`} className={styles.authorLink}>
                {author.name}
              </Link>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span>Published {formatDate(guide.published)}</span>
          <span aria-hidden="true">·</span>
          <span>Updated {formatDate(guide.updated)}</span>
        </p>

        {guide.sections.map((section) => (
          <section key={section.heading} className={styles.section}>
            <h2>{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {section.list ? (
              <ul>
                {section.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        <section className={styles.takeaways} aria-labelledby="takeaways">
          <h2 id="takeaways">The short version</h2>
          <ul>
            {guide.takeaways.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {guide.resource ? (
          <section className={styles.resource} aria-labelledby="resource">
            <div>
              <h2 id="resource">Take it with you</h2>
              <p>{guide.resource.note}</p>
            </div>
            <a
              href={guide.resource.href}
              download
              className={styles.resourceLink}
            >
              {guide.resource.label}
              <span aria-hidden="true">↓</span>
            </a>
          </section>
        ) : null}

        <section className={styles.faq} aria-labelledby="questions">
          <h2 id="questions">Questions this guide answers</h2>
          {guide.faq.map((item) => (
            <div key={item.question} className={styles.qa}>
              <h3 className={styles.q}>{item.question}</h3>
              <p className={styles.a}>{item.answer}</p>
            </div>
          ))}
        </section>

        <section className={styles.cta} aria-labelledby="next">
          <h2 id="next">What we would do next</h2>
          <p>
            If this matches what you are looking at, the next step is a written
            read of your project. It is free, and it does not ask for a meeting.
          </p>
          <div className={styles.ctaRow}>
            <Link href="/read" className={styles.primary}>
              Get a free written read <span aria-hidden="true">→</span>
            </Link>
            <Link href={guide.related.href} className={styles.secondary}>
              {guide.related.label}
            </Link>
          </div>
        </section>
      </article>

      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: brand.url },
          { name: "Guides", url: `${brand.url}/guides` },
          { name: copy.h1, url: `${brand.url}${path}` },
        ]}
      />
      <ArticleJsonLd
        name={copy.h1}
        description={copy.description}
        path={path}
        datePublished={guide.published}
        dateModified={guide.updated}
        authorName={author?.name ?? brand.legalName}
        authorUrl={author ? `${brand.url}/team/${author.id}` : brand.url}
        authorId={author?.id}
        image={`${brand.url}${path}/opengraph-image`}
        section="Engineering"
      />
      <FAQPageJsonLd items={guide.faq} />
    </div>
  );
}