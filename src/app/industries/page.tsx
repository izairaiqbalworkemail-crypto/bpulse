import type { Metadata } from "next";
import { Trail } from "@/components/Trail";
import { Board } from "@/components/pulse/industries5/Board";
import {
  STUDY_LINE,
  board,
  fields,
  totalRecords,
  travelling,
} from "@/components/pulse/industries5/data";
import { Explorer } from "@/components/pulse/industries5/Explorer";
import {
  Actions,
  FieldPanel,
  NotHere,
  Start,
  Travel,
} from "@/components/pulse/industries5/Sections";
import s from "@/components/pulse/industries5/i5.module.css";
import { publishedIndustries } from "@/content/knowledge";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { CollectionPageJsonLd } from "@/lib/JsonLd";

export const metadata: Metadata = metadataFor("/industries");

type Query = Promise<{ [key: string]: string | string[] | undefined }>;

/* Without scripts every panel and every held-back row is shown. */
const withoutScripts = `[data-panel],[data-extra]{display:revert!important}`;

export default async function IndustriesPage({
  searchParams,
}: {
  searchParams: Query;
}) {
  const query = await searchParams;
  const asked = typeof query.field === "string" ? query.field : undefined;
  const initial = fields.find((f) => f.id === asked)?.id ?? fields[0].id;
  const copy = seoCopy["/industries"];
  const now = new Date();

  return (
    <div className={`bp-page ${s.page}`}>
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>
      <CollectionPageJsonLd
        name={copy.h1}
        description={copy.description}
        path="/industries"
        items={publishedIndustries.map((industry) => ({
          name: industry.name,
          url: industry.href,
        }))}
      />

      <header className={s.hero}>
        <div className={`${s.shell} ${s.heroGrid}`}>
          <div className={s.heroText}>
            <Trail items={[{ name: "Industries" }]} path="/industries" />
            <h1>
              Software engineering <em>by industry</em>
            </h1>
            <p>
              Every field has its own rules, and the same hard problems underneath. See the
              ones we have worked through in yours.
            </p>
            <Actions />
            <dl className={s.facts}>
              <div>
                <dt>Fields</dt>
                <dd>{fields.length}</dd>
              </div>
              <div>
                <dt>Project records</dt>
                <dd>{totalRecords}</dd>
              </div>
              <div>
                <dt>Shared problems</dt>
                <dd>{travelling.length}</dd>
              </div>
            </dl>
          </div>
          <div className={s.heroArt}>
            <Board data={board} />
          </div>
        </div>
      </header>

      <section className={`${s.band} ${s.white}`} aria-labelledby="fields-title" id="fields">
        <div className={s.shell}>
          <header className={s.head}>
            <h2 id="fields-title">Find your field</h2>
            <p>{STUDY_LINE}</p>
          </header>
          <Explorer
            key={initial}
            tabs={fields.map((f) => ({ id: f.id, short: f.short, records: f.records }))}
            initial={initial}
            panels={fields.map((f) => ({ id: f.id, node: <FieldPanel field={f} /> }))}
          />
        </div>
      </section>

      <Travel />
      <Start now={now} />
      <NotHere />
    </div>
  );
}
