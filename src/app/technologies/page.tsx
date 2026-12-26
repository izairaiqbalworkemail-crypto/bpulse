import type { Metadata } from "next";
import { Trail } from "@/components/Trail";
import { Blueprint } from "@/components/pulse/tech5/Blueprint";
import { blueprint } from "@/components/pulse/tech5/geometry";
import {
  explorerItems,
  layers,
  mostPeople,
  mostProjects,
  stats,
  STUDY_LINE,
} from "@/components/pulse/tech5/data";
import { Explorer } from "@/components/pulse/tech5/Explorer";
import {
  Actions,
  Closing,
  Combos,
  People,
} from "@/components/pulse/tech5/Sections";
import s from "@/components/pulse/tech5/t5.module.css";
import { publishedTechnologies } from "@/content/knowledge";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { CollectionPageJsonLd } from "@/lib/JsonLd";

export const metadata: Metadata = metadataFor("/technologies");

type Query = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

/* Everything held back behind a "Show all" is shown when scripts are off. */
const withoutScripts = `[data-extra]{display:revert!important}`;

export default async function TechnologiesPage({
  searchParams,
}: {
  searchParams: Query;
}) {
  const query = await searchParams;
  const asked = one(query.layer);
  const layer = layers.find((l) => l === asked) ?? "All";
  const copy = seoCopy["/technologies"];

  return (
    <div className={`bp-page ${s.page}`}>
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>
      <CollectionPageJsonLd
        name={copy.h1}
        description={copy.description}
        path="/technologies"
        items={publishedTechnologies.map((technology) => ({
          name: technology.name,
          url: technology.href,
        }))}
      />

      <header className={s.hero}>
        <div className={`${s.shell} ${s.heroGrid}`}>
          <div className={s.heroText}>
            <Trail items={[{ name: "Technologies" }]} path="/technologies" />
            <h1>
              The technology <em>behind the work</em>
            </h1>
            <p>
              {stats.technologies} technologies, each with the project records
              that use it and the specialists who list it.
            </p>
            <Actions />
          </div>
          <div className={s.heroArt}>
            <Blueprint data={blueprint} />
            <p className={s.legend}>
              <i aria-hidden="true" />
              Lines join technologies named on the same project record.
            </p>
          </div>
        </div>
      </header>

      <section
        className={`${s.band} ${s.white}`}
        aria-labelledby="stack-title"
        id="stack"
      >
        <div className={s.shell}>
          <header className={s.head}>
            <h2 id="stack-title">Find your stack</h2>
            <p>{STUDY_LINE}</p>
          </header>
          <Explorer
            items={explorerItems}
            layers={layers}
            mostProjects={mostProjects}
            mostPeople={mostPeople}
            initialLayer={layer}
            initialQuery={one(query.q) ?? ""}
          />
        </div>
      </section>

      <Combos />
      <People />
      <Closing />
    </div>
  );
}
