import Link from "next/link";
import type { CSSProperties } from "react";
import { brand } from "@/config/brand";
import { findCapability } from "@/content/capabilities";
import { technologyCopy } from "@/content/discover";
import {
  industryForProject,
  technologies,
  type Technology,
} from "@/content/knowledge";
import { BrandMark } from "@/components/BrandMark";
import { technologySeo } from "@/content/seo-copy";
import { BreadcrumbJsonLd, FAQPageJsonLd } from "@/lib/JsonLd";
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
  STUDY_LINE,
  TechChip,
} from "./bits";
import { LayerGlyph, layerName, PointArt, plateTone } from "./glyphs";
import { Live } from "./Live";
import s from "./d.module.css";

/** The published industries this technology's projects fall in, with counts. */
function fieldsOf(technology: Technology) {
  const fields = new Map<string, { name: string; href: string; n: number }>();
  for (const project of technology.projects) {
    const industry = industryForProject(project);
    if (!industry?.published) continue;
    const entry = fields.get(industry.id);
    if (entry) entry.n += 1;
    else fields.set(industry.id, { name: industry.short, href: industry.href, n: 1 });
  }
  return [...fields.values()].sort((a, b) => b.n - a.n);
}

/** How many of this technology's projects also name each companion. */
function companions(technology: Technology) {
  return technology.usedWith.map((name) => ({
    name,
    n: technology.projects.filter((p) => p.technologies.includes(name)).length,
  }));
}

export function TechnologyPage({
  technology,
  now,
}: {
  technology: Technology;
  now: Date;
}) {
  const copy = technologyCopy[technology.id];
  const seo = technologySeo(technology);
  const { name, group } = technology;
  const total = technology.projects.length;
  const listed = technology.people.length;
  const hasProjects = total > 0;
  // With no project to derive them from, the capability links are editorial.
  const capabilities = hasProjects
    ? technology.capabilities
    : (copy.related ?? []).map(findCapability).filter((c) => c !== undefined);
  const capability = capabilities[0];
  const faq = faqFor(copy.faq, name, technology.projects, capabilities, listed);
  const fields = fieldsOf(technology);
  const beside = companions(technology);
  const bars = total > 1 ? beside.slice(0, 5) : [];
  const moreBeside = beside.slice(bars.length);
  const sameLayer = technologies.filter(
    (t) => t.group === group && t.id !== technology.id && t.published,
  );
  const points = copy.patterns.slice(0, 3);
  // The search heading in full: the name as the object, the rest beneath it.
  const rest = seo.h1.startsWith(name) ? seo.h1.slice(name.length).trim() : seo.h1;

  const around = (
    <>
      {sameLayer.length > 0 && (
        <div className={s.group}>
          <p className={s.groupLabel}>Same layer</p>
          <div className={s.chips}>
            {sameLayer.map((t) => (
              <TechChip key={t.id} name={t.name} />
            ))}
          </div>
        </div>
      )}
      {fields.length > 0 && (
        <div className={s.group}>
          <p className={s.groupLabel}>Fields</p>
          <div className={s.chips}>
            {fields.map((f) => (
              <Link key={f.href} href={f.href} className={s.chip}>
                {f.name}
                <small>{f.n}</small>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );

  const people = listed > 0 && (
    <section
      className={`bp-shell ${s.band}${hasProjects ? "" : ` ${s.flush}`}`}
      aria-labelledby="people"
    >
      <Head
        id="people"
        title={
          <>
            {count(listed, "specialist")} <em>{listed === 1 ? "lists" : "list"} it.</em>
          </>
        }
        line="From their own published stacks, not project credits."
      />
      <People ids={technology.people} />
    </section>
  );

  return (
    <article className={`bp-page ${s.page}`} data-dsc="">
      <Live id={technology.id} />
      <BreadcrumbJsonLd
        items={[
          { name: "Technologies", url: brand.url + "/technologies" },
          { name, url: brand.url + technology.href },
        ]}
      />
      <FAQPageJsonLd items={faq} />

      <header className={`bp-shell ${s.hero}`}>
        <div className={s.heroText}>
          <Link href="/technologies" className={s.back}>
            <LayerGlyph group={group} />
            {layerName[group]} layer
          </Link>
          <h1>
            <span className={s.nameRow}>
              <BrandMark name={name} size={96} hero />
              <span
                className={s.name}
                data-size={name.length > 10 ? "l" : name.length > 6 ? "m" : "s"}
              >
                {name}
              </span>
            </span>{" "}
            <span className={s.nameRest}>{rest}</span>
          </h1>
          <p className={s.lede} style={{ maxWidth: "38ch" }}>
            {seo.intro}
          </p>
          <Cta capability={capability} />
          {!hasProjects && (
            <p className={s.note}>
              No project page names {name} yet. This page shows who lists it and
              general practice.
            </p>
          )}
        </div>
        <div className={s.plate} style={plateTone[group]}>
          <div className={s.plateBack} aria-hidden="true">
            <LayerGlyph group={group} />
          </div>
          {hasProjects && (
            <p className={s.stat}>
              <b>{total}</b>
              <span>{total === 1 ? "project page" : "project pages"}</span>
            </p>
          )}
          {listed > 0 && (
            <p className={s.stat}>
              <b>{listed}</b>
              <span>{listed === 1 ? "specialist lists it" : "specialists list it"}</span>
            </p>
          )}
        </div>
      </header>

      {hasProjects ? (
        <section className={`bp-shell ${s.band} ${s.flush}`} aria-labelledby="projects">
          <Head
            id="projects"
            title={
              <>
                Where <em>{name}</em> is used
              </>
            }
            line={STUDY_LINE}
          />
          <Covers projects={technology.projects} />
        </section>
      ) : (
        people
      )}

      <section className={`${s.ink} ${s.band}`} aria-labelledby="patterns">
        <div className="bp-shell">
          <Head
            id="patterns"
            title={hasProjects ? "What it is good for" : "The decisions that matter"}
            line={
              hasProjects
                ? undefined
                : "General engineering practice, not an account of a project."
            }
          />
          <ol className={s.points} data-n={points.length}>
            {points.map((item, i) => (
              <li key={item.title} data-rv="" style={delay(i)}>
                <div className={s.point}>
                  <PointArt n={i} className={s.pointArt} />
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <Pattern item={item} label="The approach" />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${s.mist} ${s.band}`} aria-labelledby="beside">
        {bars.length > 0 ? (
          <div className={`bp-shell ${s.along}`}>
            <div>
              <Head
                id="beside"
                title="Most often used with"
                line={`Counted across the ${total} project pages that name ${name}.`}
              />
              <div className={s.alongSide} data-rv="">
                {around}
              </div>
            </div>
            <div data-rv="">
              <ul className={s.bars}>
                {bars.map((item, i) => (
                  <li
                    key={item.name}
                    className={s.bar}
                    style={{ "--w": item.n / total, ...delay(i, 70) } as CSSProperties}
                  >
                    <span className={s.barName}>
                      <BrandMark name={item.name} size={30} />
                      {item.name}
                    </span>
                    <span className={s.track} aria-hidden="true">
                      <i />
                    </span>
                    <span className={s.barCount}>
                      {item.n} of {total}
                    </span>
                  </li>
                ))}
              </ul>
              {moreBeside.length > 0 && (
                <details className={s.more}>
                  <summary>Show all {beside.length}</summary>
                  <div className={s.chips}>
                    {moreBeside.map((item) => (
                      <TechChip key={item.name} name={item.name} note={String(item.n)} />
                    ))}
                  </div>
                </details>
              )}
            </div>
          </div>
        ) : (
          <div className="bp-shell">
            <Head id="beside" title="Around it in the stack" />
            <div className={s.alongRow} data-rv="">
              {beside.length > 0 && (
                <div className={s.group}>
                  <p className={s.groupLabel}>
                    Named beside it on {count(total, "project page")}
                  </p>
                  <div className={s.chips}>
                    {beside.map((item) => (
                      <TechChip key={item.name} name={item.name} />
                    ))}
                  </div>
                </div>
              )}
              {around}
              {capabilities.length > 0 && (
                <div className={s.group}>
                  <p className={s.groupLabel}>Related services</p>
                  <div className={s.chips}>
                    {capabilities.slice(0, 4).map((c) => (
                      <Link key={c.id} href={c.href} className={s.chip}>
                        {c.need}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {hasProjects && people}

      <Closing capability={capability} faq={faq} now={now} />
      <MobileBar label={name} capability={capability} />
    </article>
  );
}
