import Link from "next/link";
import { brand } from "@/config/brand";
import { stats, technologies, type Technology } from "@/content/knowledge";
import { seoCopy } from "@/content/seo-copy";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { Closing, count, Cta, Head, MobileBar } from "./bits";
import { IsoStack, layerName, layerOrder, Swatch } from "./glyphs";
import { Live } from "./Live";
import { StackSwitch } from "./StackSwitch";
import s from "./d.module.css";

const most = (pick: (t: Technology) => number) =>
  Math.max(...technologies.map(pick), 1);
const mostProjects = most((t) => t.projects.length);
const mostPeople = most((t) => t.people.length);

/** A derived count as a row of dots, with the number beside it. */
function Meter({
  kind,
  label,
  n,
  of,
}: {
  kind: "projects" | "people";
  label: string;
  n: number;
  of: number;
}) {
  return (
    <span className={s.meter} data-kind={kind}>
      {label}
      <span className={s.dots} aria-hidden="true">
        {Array.from({ length: of }, (_, i) => (
          <i key={i} data-on={i < n || undefined} />
        ))}
      </span>
      <b>{n}</b>
    </span>
  );
}

function Tile({ technology }: { technology: Technology }) {
  return (
    <Link href={technology.href} className={s.tile}>
      <span className={s.tileName}>
        {technology.name}
        <i aria-hidden="true">↗</i>
      </span>
      <span className={s.meters}>
        <Meter
          kind="projects"
          label="Projects"
          n={technology.projects.length}
          of={mostProjects}
        />
        <Meter
          kind="people"
          label="Specialists"
          n={technology.people.length}
          of={mostPeople}
        />
      </span>
    </Link>
  );
}

export function TechnologyIndex({ now }: { now: Date }) {
  const copy = seoCopy["/technologies"];
  const groups = layerOrder
    .map((group) => ({
      group,
      pages: technologies.filter((t) => t.group === group && t.published),
      rest: technologies.filter((t) => t.group === group && !t.published),
    }))
    .filter((g) => g.pages.length + g.rest.length > 0);
  const drawn = groups.filter((g) => g.pages.length > 0).map((g) => g.group);

  const layers = groups.map(({ group, pages, rest }) => ({
    id: group,
    label: layerName[group],
    node: (
      <section className={s.layer} aria-labelledby={`layer-${group}`}>
        <header className={s.layerHead}>
          <Swatch group={group} />
          <div>
            <h3 id={`layer-${group}`}>{layerName[group]}</h3>
            <p>
              {pages.length > 0
                ? count(pages.length, "page")
                : count(rest.length, "technology", "technologies")}
            </p>
          </div>
        </header>
        <div className={s.layerBody}>
          {pages.length > 0 && (
            <ul className={s.tiles}>
              {pages.map((technology) => (
                <li key={technology.id}>
                  <Tile technology={technology} />
                </li>
              ))}
            </ul>
          )}
          {rest.length > 0 && (
            <details className={s.more}>
              <summary>
                {pages.length > 0
                  ? `Show all ${pages.length + rest.length}`
                  : `Show all ${rest.length}`}
              </summary>
              <ul className={s.chips}>
                {rest.map((technology) => (
                  <li key={technology.id} className={`${s.chip} ${s.chipQuiet}`}>
                    {technology.name}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </section>
    ),
  }));

  return (
    <div className={`bp-page ${s.page}`} data-dsc="">
      <Live id="technologies" />
      <BreadcrumbJsonLd
        items={[{ name: "Technologies", url: brand.url + "/technologies" }]}
      />
      <header className={`bp-shell ${s.hero}`}>
        <div className={s.heroText}>
          <h1 className={s.h1}>
            The technology <em>behind the work.</em>
          </h1>
          <p className={s.lede}>{copy.intro}</p>
          <Cta />
        </div>
        <IsoStack groups={drawn} />
      </header>

      <section className={`${s.mist} ${s.band}`} aria-labelledby="stack">
        <div className="bp-shell">
          <Head
            id="stack"
            title={
              <>
                {count(drawn.length, "layer")}, <em>one team.</em>
              </>
            }
            line={`${count(stats.technologies, "technology", "technologies")} with a page. Dots count project pages and specialists’ own stacks.`}
          />
          <StackSwitch layers={layers} />
        </div>
      </section>

      <Closing now={now} />
      <MobileBar label="Technologies" />
    </div>
  );
}
