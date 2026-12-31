import Link from "next/link";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { guides, readingMinutes } from "@/content/guides";
import { guideNotes } from "@/content/guide-notes";
import { specialists } from "@/content/specialists";
import { CollectionPageJsonLd } from "@/lib/JsonLd";
import { Page } from "@/components/pulse/landing5/Shell";
import { Library } from "./Library";
import { Icon } from "./Controls";
import s from "./guides.module.css";

export const metadata = metadataFor("/guides");
const copy = seoCopy["/guides"];

export default function GuidesPage() {
  const entries = guides.map((guide) => {
    const { volume, cover, topic, prompt, terms } = guideNotes[guide.slug];
    const author = specialists.find((person) => person.id === guide.authorId);
    return {
      slug: guide.slug,
      title: guide.h1,
      minutes: readingMinutes(guide),
      author: author?.name ?? "Breakthrough Pulse",
      volume,
      cover,
      topic,
      prompt,
      terms: terms + " " + guide.title,
    };
  });
  return (
    <Page>
      <div className={s.surface}>
        <Library entries={entries} title={copy.h1} intro={copy.intro} />
        <div className={s.wrap}>
          <section className={s.ask}>
            <div>
              <h2>Stuck on your own project?</h2>
              <p>
                Tell us what you’re deciding. An engineer will write back with
                what they’d check first.
              </p>
            </div>
            <Link href="/read" className={s.primary}>
              Get a free project review <Icon name="arrow" />
            </Link>
          </section>
        </div>
        <noscript>
          <style>{`.${s.search},.${s.bookmark},.${s.topics}{display:none}`}</style>
        </noscript>
      </div>
      <CollectionPageJsonLd
        name={copy.title}
        description={copy.description}
        path="/guides"
        items={guides.map((guide) => ({
          name: guide.title,
          url: "/guides/" + guide.slug,
          description: guide.description,
        }))}
      />
    </Page>
  );
}
