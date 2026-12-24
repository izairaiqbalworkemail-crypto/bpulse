import Link from "next/link";
import type { CSSProperties } from "react";
import { brand } from "@/config/brand";
import {
  type Industry,
  publishedIndustries,
  technologyHref,
} from "@/content/knowledge";
import { seoCopy } from "@/content/seo-copy";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { Arrow, Closing, count, Cta, delay, Head, MobileBar } from "./bits";
import { FieldGlyph } from "./glyphs";
import { Live } from "./Live";
import s from "./d.module.css";

const tones = ["blue", "white", "ink", "mint", "coral", "mist"];
export const toneOf = (industry: Industry) =>
  tones[publishedIndustries.indexOf(industry) % tones.length];

/** Three stack names for a tile: technologies with a page first. */
function leadStack(industry: Industry) {
  const paged = industry.technologies.filter((name) => technologyHref(name));
  const others = industry.technologies.filter((name) => !technologyHref(name));
  return [...paged, ...others].slice(0, 3);
}

/** Where each glyph token sits in the hero figure, as percentages. */
const spots = [
  [4, 8],
  [39, 0],
  [72, 16],
  [14, 46],
  [48, 36],
  [66, 66],
];

export function IndustryIndex({ now }: { now: Date }) {
  const copy = seoCopy["/industries"];
  return (
    <div className={`bp-page ${s.page}`} data-dsc="">
      <Live id="industries" />
      <BreadcrumbJsonLd
        items={[{ name: "Industries", url: brand.url + "/industries" }]}
      />
      <header className={`bp-shell ${s.hero}`}>
        <div className={s.heroText}>
          <h1 className={s.h1}>
            Software engineering <em>by industry.</em>
          </h1>
          <p className={s.lede} style={{ maxWidth: "38ch" }}>
            {copy.intro}
          </p>
          <Cta />
        </div>
        <div className={s.slope} aria-hidden="true">
          {publishedIndustries.slice(0, spots.length).map((industry, i) => (
            <span
              key={industry.id}
              className={s.token}
              data-tone={toneOf(industry)}
              style={
                {
                  "--x": `${spots[i][0]}%`,
                  "--y": `${spots[i][1]}%`,
                  "--i": i,
                } as CSSProperties
              }
            >
              <FieldGlyph id={industry.id} />
            </span>
          ))}
        </div>
      </header>

      <section className={`bp-shell ${s.band} ${s.flush}`} aria-labelledby="fields">
        <Head
          id="fields"
          title={
            <>
              {count(publishedIndustries.length, "field")}, <em>open any one.</em>
            </>
          }
          line="Each opens on its problems, the engineering answers and the project pages behind them."
        />
        <ul className={s.fields}>
          {publishedIndustries.map((industry, i) => (
            <li key={industry.id}>
              <Link
                href={industry.href}
                className={s.field}
                data-tone={toneOf(industry)}
                data-rv=""
                style={delay(i % 3)}
              >
                <span className={s.fieldTop}>
                  <FieldGlyph id={industry.id} className={s.fieldGlyph} />
                  <span className={s.disc} aria-hidden="true">
                    <Arrow />
                  </span>
                </span>
                <FieldGlyph id={industry.id} className={s.fieldGhost} />
                <h3 className={s.fieldName}>
                  {industry.name}
                  <small>{count(industry.projects.length, "project")}</small>
                </h3>
                <span className={s.chips}>
                  {leadStack(industry).map((name) => (
                    <span key={name} className={s.chip}>
                      {name}
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <Closing now={now} />
      <MobileBar label="Industries" />
    </div>
  );
}
