import Link from "next/link";
import { brand } from "@/config/brand";
import { industryCopy } from "@/content/discover";
import {
  type Industry,
  publishedIndustries,
  technologies,
  type TechnologyGroup,
} from "@/content/knowledge";
import { getProject } from "@/content/projects";
import { industrySeo } from "@/content/seo-copy";
import { BreadcrumbJsonLd, FAQPageJsonLd } from "@/lib/JsonLd";
import { ProjectCover } from "../Poster";
import {
  Closing,
  count,
  Covers,
  Cta,
  delay,
  faqFor,
  Head,
  MobileBar,
  Pattern,
  People,
  Sources,
  STUDY_LINE,
  TechChip,
} from "./bits";
import { FieldGlyph, layerName, layerOrder, Swatch } from "./glyphs";
import { Live } from "./Live";
import s from "./d.module.css";

const numerals = ["One", "Two", "Three"];

/** The industry's stack by layer. A tag with no layer is a practice. */
function stackOf(industry: Industry) {
  const groupOf = new Map(technologies.map((t) => [t.name, t.group]));
  const groups = new Map<TechnologyGroup | "practice", string[]>();
  for (const name of industry.technologies) {
    const key = groupOf.get(name) ?? "practice";
    groups.set(key, [...(groups.get(key) ?? []), name]);
  }
  return [
    ...layerOrder
      .filter((g) => groups.has(g))
      .map((g) => ({ id: g, group: g, label: layerName[g], names: groups.get(g)! })),
    ...(groups.has("practice")
      ? [
          {
            id: "practice",
            group: "Other" as TechnologyGroup,
            label: "Practices",
            names: groups.get("practice")!,
          },
        ]
      : []),
  ];
}

/** The search heading with the industry's own words in blue. */
function Title({ text, name }: { text: string; name: string }) {
  if (text.toLowerCase().startsWith(name.toLowerCase()))
    return (
      <>
        <em>{text.slice(0, name.length)}</em>
        {text.slice(name.length)}
      </>
    );
  const cut = text.lastIndexOf(" ");
  return (
    <>
      {text.slice(0, cut)} <em>{text.slice(cut + 1)}</em>
    </>
  );
}

export function IndustryPage({
  industry,
  now,
}: {
  industry: Industry;
  now: Date;
}) {
  const copy = industryCopy[industry.id];
  const seo = industrySeo(industry);
  const lead = getProject(copy.lead);
  const field = industry.short.toLowerCase();
  const capability = industry.capabilities[0];
  const faq = faqFor(copy.faq, field, industry.projects, industry.capabilities);
  const pairs = copy.problems.slice(0, 3);
  const extra = copy.problems.slice(3);
  const stack = stackOf(industry);
  const others = publishedIndustries.filter((i) => i.id !== industry.id);

  return (
    <article className={`bp-page ${s.page}`} data-dsc="">
      <Live id={industry.id} />
      <BreadcrumbJsonLd
        items={[
          { name: "Industries", url: brand.url + "/industries" },
          { name: industry.name, url: brand.url + industry.href },
        ]}
      />
      <FAQPageJsonLd items={faq} />

      <header className={`bp-shell ${s.hero}`}>
        <div className={s.heroText}>
          <Link href="/industries" className={s.back}>
            <FieldGlyph id={industry.id} />
            All industries
          </Link>
          <h1 className={s.h1}>
            <Title text={seo.h1} name={industry.name} />
          </h1>
          <p className={s.lede} style={{ maxWidth: "36ch" }}>
            {seo.intro}
          </p>
          <Cta capability={capability} />
        </div>
        <div className={s.plate}>
          <div className={s.plateCover} aria-hidden="true">
            <ProjectCover project={lead} />
          </div>
          <span className={s.plateGlyph} aria-hidden="true">
            <FieldGlyph id={industry.id} />
          </span>
          <p className={s.stat}>
            <b>{industry.projects.length}</b>
            <span>project pages</span>
          </p>
          <p className={s.stat}>
            <b>{industry.technologies.length}</b>
            <span>stack entries</span>
          </p>
        </div>
      </header>

      <section className={`${s.mist} ${s.band}`} aria-labelledby="problems">
        <div className="bp-shell">
          <Head
            id="problems"
            title={
              <>
                {numerals[pairs.length - 1] ?? pairs.length} problems, <em>answered.</em>
              </>
            }
            line="Each pairs what goes wrong with the engineering pattern that answers it."
          />
          <ol className={s.pairs}>
            {pairs.map((item, i) => (
              <li key={item.title} data-rv="" style={delay(i)}>
                <div className={s.pair}>
                  <div className={s.problem}>
                    <p className={s.tag}>Problem</p>
                    <h3>{item.title}</h3>
                  </div>
                  <div className={s.answer}>
                    <p className={s.tag}>Answer</p>
                    <p>{item.short ?? item.approach}</p>
                    <Pattern item={item} label="The full pattern" withBody />
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {extra.length > 0 && (
            <details className={s.more}>
              <summary>Show all {copy.problems.length} problems</summary>
              <ol className={`${s.extra} ${s.moreBody}`}>
                {extra.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.approach}</p>
                    <Sources ids={item.projects} />
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>
      </section>

      <section className={`bp-shell ${s.band}`} aria-labelledby="projects">
        <Head
          id="projects"
          title={
            <>
              Project pages in <em>{field}</em>
            </>
          }
          line={STUDY_LINE}
        />
        <Covers projects={industry.projects} />
      </section>

      <section className={`${s.mist} ${s.band}`} aria-labelledby="stack">
        <div className="bp-shell">
          <Head
            id="stack"
            title="The stack, by layer"
            line={`${count(industry.technologies.length, "entry", "entries")} named on these project pages.`}
          />
          <ul className={s.stack}>
            {stack.map((group, i) => (
              <li key={group.id} className={s.stackGroup} data-rv="" style={delay(i, 60)}>
                <header>
                  <Swatch group={group.group} />
                  {group.label}
                </header>
                <div className={s.chips}>
                  {group.names.map((name) => (
                    <TechChip key={name} name={name} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`bp-shell ${s.band}`} aria-labelledby="people">
        <Head
          id="people"
          title={
            <>
              People <em>for this work</em>
            </>
          }
          line="Relevant specialists, matched by discipline. Not project credits."
        />
        <People ids={industry.relevantPeople} />
      </section>

      <Closing capability={capability} faq={faq} now={now} />

      <nav className={`bp-shell ${s.switch}`} aria-label="Other industries">
        <p>Other industries</p>
        <ul>
          {others.map((other) => (
            <li key={other.id}>
              <Link href={other.href}>
                <FieldGlyph id={other.id} />
                {other.short}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <MobileBar label={industry.short} capability={capability} />
    </article>
  );
}
