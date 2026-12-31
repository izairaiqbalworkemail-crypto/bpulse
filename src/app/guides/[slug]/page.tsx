import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { guideSeo } from "@/content/seo-copy";
import { guides, readingMinutes } from "@/content/guides";
import { specialists } from "@/content/specialists";
import { brand } from "@/config/brand";
import { ArticleJsonLd, FAQPageJsonLd } from "@/lib/JsonLd";
import { Trail } from "@/components/Trail";
import { Page } from "@/components/pulse/landing5/Shell";
import { Portrait } from "@/components/pulse/Portrait";
import { guideNotes, sources } from "@/content/guide-notes";
import { Cover } from "../Cover";
import { Bookmark, Checklist, Contents, Icon } from "../Controls";
import { Worksheet } from "../Worksheet";
import s from "../guides.module.css";
import a from "../article.module.css";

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
  const path = "/guides/" + guide.slug;
  const notes = guideNotes[guide.slug];
  const next = guides.find((item) => item.slug === notes.next)!;
  const example = notes.example;
  const outline = [
    [
      "example",
      typeof example === "string" ? "Interactive worksheet" : "Worked example",
    ],
    ...guide.sections.map((section, i) => ["part-" + (i + 1), section.heading]),
    ["checklist", "Your checklist"],
    ["questions", "Questions"],
    ["sources", "Sources"],
  ];
  const links = <Contents outline={outline} />;
  return (
    <Page>
      <article className={s.surface}>
        <header className={s.wrap}>
          <Trail
            path={path}
            items={[{ name: "Guides", href: "/guides" }, { name: copy.h1 }]}
          />
          <div className={a.hero}>
            <div className={s.micro}>
              <strong>{notes.topic}</strong>
              <span>{readingMinutes(guide)} min read</span>
            </div>
            <h1>{copy.h1}</h1>
            <p>{copy.intro}</p>
            <div className={a.byline}>
              {author ? (
                <Link href={"/team/" + author.id}>
                  <Portrait className={a.face} person={author} sizes="40px" />
                  {author.name}
                </Link>
              ) : (
                <Link href="/about">Breakthrough Pulse</Link>
              )}
              <time dateTime={guide.updated}>
                {guide.published === guide.updated ? "Published" : "Updated"}{" "}
                {formatDate(guide.updated)}
              </time>
              <Bookmark label slug={guide.slug} name={copy.h1} />
            </div>
            <div className={a.book}>
              <Cover {...notes} />
            </div>
          </div>
        </header>
        <div className={a.paper}>
          <div className={s.wrap + " " + a.layout}>
            <nav className={a.toc} aria-label="Guide contents">
              <p>In this guide</p>
              {links}
              <details>
                <summary>In this guide</summary>
                {links}
              </details>
            </nav>
            <div className={a.body}>
              <section id="example" className={a.example}>
                {typeof example === "string" ? (
                  <Worksheet kind={example} />
                ) : (
                  <>
                    <span className={a.caption}>Worked example</span>
                    <h2>{example.title}</h2>
                    <table aria-label={example.title}>
                      <thead>
                        <tr>
                          {example.headings.map((h) => (
                            <th scope="col" key={h}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {example.rows.map(([row, ...cells]) => (
                          <tr key={row}>
                            <th scope="row">{row}</th>
                            {cells.map((cell, i) => (
                              <td key={i}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className={a.note}>{example.note}</p>
                  </>
                )}
              </section>
              {guide.slug === "llm-evaluation" && (
                <aside className={a.evidence}>
                  <h3>What the survey measured</h3>
                  <p>
                    Of the 33,244 people who answered{" "}
                    <a href={sources.survey.href}>
                      Stack Overflow’s 2025 question
                    </a>{" "}
                    on AI accuracy, 46% expressed distrust and 33% expressed
                    trust. These are opinions about development tools. They tell
                    you nothing about the error rate of your own assistant.
                  </p>
                  <p>
                    The <a href={sources.methods.href}>survey team</a> recruited
                    mainly through Stack Overflow. More active users were more
                    likely to see the invitation.
                  </p>
                </aside>
              )}
              {guide.resource && (
                <aside className={a.resource}>
                  <a href={guide.resource.href} download>
                    {guide.resource.label} <Icon name="download" />
                  </a>
                  <p>{guide.resource.note}</p>
                </aside>
              )}
              {guide.sections.map((section, i) => (
                <section
                  className={a.part}
                  id={"part-" + (i + 1)}
                  key={section.heading}
                >
                  <h2>{section.heading}</h2>
                  {section.paragraphs.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                  {section.list && (
                    <ul>
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
              <aside className={a.key}>
                <h2>The short version</h2>
                <ul>
                  {guide.takeaways.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </aside>
              <section id="checklist">
                <h2>Your checklist</h2>
                <Checklist
                  slug={guide.slug}
                  title={copy.h1}
                  items={notes.checklist}
                />
              </section>
              <section id="questions">
                <h2>Questions</h2>
                {guide.faq.map((q) => (
                  <details key={q.question}>
                    <summary>{q.question}</summary>
                    <p>{q.answer}</p>
                  </details>
                ))}
              </section>
              <section id="sources" className={a.sources}>
                <h2>Sources &amp; further reading</h2>
                <p>
                  Breakthrough Pulse prepared the examples and checklist.{" "}
                  {notes.sources.includes("pricing")
                    ? "Studio prices are standard rates in USD. Check the pricing page for current offers."
                    : "The sources below explain the methods behind this guide."}
                </p>
                {notes.sources.map((key) => {
                  const source = sources[key];
                  return (
                    <a key={key} href={source.href}>
                      <span>
                        {source.name}
                        <Icon name="arrow" />
                      </span>
                      {source.description}
                    </a>
                  );
                })}
              </section>
            </div>
          </div>
        </div>
        <div className={s.wrap}>
          <aside className={a.more}>
            <Link href={"/guides/" + next.slug}>
              <Cover {...guideNotes[next.slug]} />
              <div>
                <span className={a.caption}>Read next</span>
                <h2>
                  {next.h1} <Icon name="arrow" />
                </h2>
              </div>
            </Link>
            <Link href="/guides">
              Browse all guides <Icon name="arrow" />
            </Link>
          </aside>
          <section className={s.ask}>
            <div>
              <h2>Working through this yourself?</h2>
              <p>
                Send us the part you’re unsure about for a free written review.
              </p>
            </div>
            <div className={s.actions}>
              <Link className={s.primary} href="/read">
                Ask an engineer <Icon name="arrow" />
              </Link>
              <Link className={s.ghost} href={guide.related.href}>
                {guide.related.label} <Icon name="arrow" />
              </Link>
            </div>
          </section>
        </div>
        <noscript>
          <style>{`.${s.bookmark},.${s.ghost}[type=button],.${s.counter}{display:none}`}</style>
        </noscript>
      </article>
      <ArticleJsonLd
        name={copy.h1}
        description={copy.description}
        path={path}
        datePublished={guide.published}
        dateModified={guide.updated}
        authorName={author?.name ?? brand.legalName}
        authorUrl={author ? brand.url + "/team/" + author.id : brand.url}
        authorId={guide.authorId}
        image={brand.url + path + "/opengraph-image"}
        section="Engineering"
      />
      <FAQPageJsonLd items={guide.faq} />
    </Page>
  );
}
