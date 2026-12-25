import Image from "next/image";
import Link from "next/link";
import {
  aboutBeliefs,
  aboutNot,
  aboutOrigin,
  aboutStart,
  aboutWhat,
  aboutWhere,
} from "@/content/about";
import { stats } from "@/content/knowledge";
import { products, productStatusLabel, productsIntro } from "@/content/products";
import { findProject, projectStatusLabel } from "@/content/projects";
import { getSpecialist } from "@/content/specialists";
import { Trail } from "@/components/Trail";
import { Portrait } from "../Portrait";
import { directory } from "../people/portfolio";
import { ActionBar, Arrow } from "../people2/ActionBar";
import { Reveal } from "../people2/Reveal";
import page from "../people2/people.module.css";
import { ACTION, startHref, teamHref } from "./routes";
import b from "./base.module.css";
import s from "./about.module.css";

function firstSentence(text: string): [string, string] {
  const cut = text.indexOf(". ");
  return cut === -1 ? [text, ""] : [text.slice(0, cut + 1), text.slice(cut + 2)];
}

/** Where a belief can be checked. A study is named as a study, never as delivery. */
function checkLabel(href: string, mark: string) {
  if (href.startsWith("/work/")) {
    const project = findProject(href.replace("/work/", ""));
    if (project) return `${project.name} · ${projectStatusLabel[project.status]}`;
  }
  return mark.charAt(0).toUpperCase() + mark.slice(1);
}

export function AboutPage() {
  const founder = getSpecialist("aneeb");
  const [place, market, offset, ...terms] = aboutWhere;
  const [city, ...restOfHeading] = aboutWhat.heading.replace(/\.$/, "").split(" ").reverse();
  const cityName = place.fact.split(",")[0];

  return (
    <div className={`bp-page ${page.page} ${b.root}`}>
      {/* ── First screen: what and where, with everyone in view ── */}
      <header className={`${b.ink} ${s.hero}`}>
        <div className={`bp-shell ${s.heroIn}`}>
          <div className={s.heroSay}>
            <div className={b.crumb}>
              <Trail items={[{ name: "About" }]} />
            </div>
            <h1 className={`${b.h1} ${s.title}`}>
              {restOfHeading.reverse().join(" ")} <em>{city}.</em>
            </h1>
            <p className={b.lede}>{aboutWhat.dek}</p>
            <Link href={startHref()} className={page.go}>
              {ACTION} <Arrow />
            </Link>
          </div>
          <ul className={s.mosaic} aria-label="The people in the studio’s network">
            {directory.map((person, n) => (
              <li key={person.id} className={b.rise} style={{ "--d": `${100 + n * 45}ms` } as React.CSSProperties}>
                <Link href={teamHref(person.id)} aria-label={person.name}>
                  <Portrait person={person} sizes="(max-width: 900px) 23vw, 150px" />
                </Link>
              </li>
            ))}
            <li className={`${b.rise} ${s.all}`} style={{ "--d": `${100 + directory.length * 45}ms` } as React.CSSProperties}>
              <Link href={teamHref()}>
                <b>{stats.people}</b>
                <span>
                  Meet the people <Arrow />
                </span>
              </Link>
            </li>
          </ul>
        </div>
        <div className="bp-shell">
        <dl className={s.facts}>
          {[place, market, offset, terms[0]].map((row) => (
            <div key={row.fact}>
              <dd>{row.fact}</dd>
              <dt>{row.note}</dt>
            </div>
          ))}
        </dl>
        </div>
      </header>

      {/* ── Who runs it ── */}
      <section className={`${b.sec} ${b.mist}`} aria-labelledby="runs">
        <div className={`bp-shell ${s.founder}`}>
          <Reveal className={s.founderFace}>
            <span className={s.plate} aria-hidden="true" />
            <div className={s.frame}>
              <Portrait person={founder} sizes="(max-width: 760px) 80vw, 460px" />
            </div>
          </Reveal>
          <Reveal className={s.founderSay}>
            <h2 id="runs" className={b.kicker}>
              Who runs the studio
            </h2>
            <p className={s.note}>{aboutOrigin.body[0]}</p>
            {aboutOrigin.body.length > 1 ? (
              <details className={s.rest}>
                <summary>Read the rest</summary>
                {aboutOrigin.body.slice(1).map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </details>
            ) : null}
            <Link href={teamHref(founder.id)} className={s.signed}>
              <span>
                <b>{aboutOrigin.signed}</b>
                {founder.role}
              </span>
              <Arrow />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── Products the studio built and runs ── */}
      <section className={`${b.sec} ${b.white}`} aria-labelledby="built">
        <div className="bp-shell">
          <div className={b.head}>
            <h2 id="built" className={b.h2}>
              Products we built <em>and run.</em>
            </h2>
            <p className={b.lede}>{productsIntro}</p>
          </div>
          <ul className={s.products}>
            {products.map((product, n) => (
              <Reveal as="li" key={product.slug} delay={n * 90}>
                <article className={s.product} data-tone={n % 2 ? "blue" : "ink"}>
                  <Link href={"/work/" + product.slug} className={s.shot} aria-label={`${product.name}: read the project`}>
                    <span className={s.browser}>
                      <span className={s.bar} aria-hidden="true">
                        <i />
                        <i />
                        <i />
                        <b>{product.site.host}</b>
                      </span>
                      <Image
                        src={product.views[0].src}
                        alt={product.views[0].alt}
                        width={1440}
                        height={900}
                        sizes="(max-width: 900px) 92vw, 620px"
                      />
                    </span>
                  </Link>
                  <div className={s.productSay}>
                    <span className={s.status}>{productStatusLabel[product.status]}</span>
                    <h3>{product.name}</h3>
                    <p>{product.line}</p>
                    <div className={s.productLinks}>
                      <Link href={"/work/" + product.slug} className={b.quiet}>
                        Read the project
                      </Link>
                      <a href={product.site.href} target="_blank" rel="noopener noreferrer" className={b.quiet}>
                        {product.site.host}
                        <svg viewBox="0 0 20 20" aria-hidden="true">
                          <path d="M6 14 14 6M7 6h7v7" />
                        </svg>
                      </a>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Where: the working day across time zones ── */}
      <section className={`bp-shell ${b.sec} ${s.where}`} aria-labelledby="where">
        <div className={s.whereSay}>
          <h2 id="where" className={b.h2}>
            {cityName} time, <em>{offset.fact}</em>
          </h2>
          <p className={b.lede}>
            We take work from the {market.fact}: {offset.note}.
          </p>
        </div>
        <Reveal as="figure" className={s.zones}>
          <svg viewBox="0 0 720 300" role="img" aria-label={`A time line from the US to ${place.fact}. ${offset.fact} is ${offset.note}.`}>
            <path className={s.axis} d="M30 220H690" />
            {Array.from({ length: 14 }, (_, n) => (
              <path key={n} className={s.tick} d={`M${40 + n * 49.2} 212v16`} />
            ))}
            <rect className={s.bandUs} x="40" y="196" width="196.8" height="48" rx="24" />
            <rect className={s.bandEu} x="433.6" y="196" width="49.2" height="48" rx="24" />
            <path className={`${s.arc} ${s.arcUs}`} d="M679.6 196C640 20 180 20 138.4 190" />
            <path className={`${s.arc} ${s.arcEu}`} d="M679.6 196C660 110 480 110 458.2 190" />
            <circle className={s.home} cx="679.6" cy="220" r="15" />
            <text className={s.zoneLabel} x="138.4" y="278" textAnchor="middle">US</text>
            <text className={s.zoneLabel} x="458.2" y="278" textAnchor="middle">Europe</text>
            <text className={s.zoneLabel} x="690" y="278" textAnchor="end">{cityName}</text>
            <text className={s.arcLabel} x="400" y="52" textAnchor="middle">9 to 13 hours ahead</text>
            <text className={s.arcLabel} x="568" y="150" textAnchor="middle">4 to 5 hours</text>
          </svg>
        </Reveal>
        <dl className={s.terms}>
          {terms.map((row) => (
            <div key={row.fact}>
              <dd>{row.fact}</dd>
              <dt>{row.note}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* ── How it works with clients, and what it is not ── */}
      <section className={`${b.sec} ${b.ink}`} aria-labelledby="how">
        <div className="bp-shell">
          <div className={b.head}>
            <h2 id="how" className={b.h2}>
              How we work <em>with clients</em>
            </h2>
            <p className={b.lede}>
              A study describes an engineering pattern. It does not say the studio delivered for
              that company.
            </p>
          </div>
          <ul className={s.creed}>
            {aboutBeliefs.map((belief, n) => (
              <Reveal as="li" key={belief.statement} delay={(n % 2) * 80}>
                <Link href={belief.href} className={s.belief}>
                  <i aria-hidden="true">{String(n + 1).padStart(2, "0")}</i>
                  <h3>{belief.statement}</h3>
                  <p>{belief.proof}</p>
                  <span className={s.check}>
                    {checkLabel(belief.href, belief.mark)} <Arrow />
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
          <div className={s.not}>
            <h3 id="not">What we are not</h3>
            <ul className={s.nots}>
              {aboutNot.map((line, n) => {
                const [say, rest] = firstSentence(line);
                const bare = say.replace(/^We are not /, "").replace(/\.$/, "");
                const subject = bare.charAt(0).toUpperCase() + bare.slice(1);
                return (
                  <Reveal as="li" key={line} delay={n * 90}>
                    <h4>
                      <span className="bp-sr">We are not </span>
                      <span className={s.struck}>{subject}</span>
                    </h4>
                    <p>{rest}</p>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* ── One action ── */}
      <section className={`${b.close} ${b.blue}`} aria-labelledby="about-close">
        <div className={`bp-shell ${b.closeIn}`}>
          <Reveal className={b.closeSay}>
            <h2 id="about-close" className={b.h2}>
              Tell us what you’re building.
            </h2>
            <Link href={startHref()} className={`${page.go} ${page.goLight}`}>
              {ACTION} <Arrow />
            </Link>
          </Reveal>
          <Reveal>
            <Link href={aboutStart.href} className={b.ticket}>
              <b>{aboutStart.heading}</b>
              <span>{aboutStart.line}</span>
              <Arrow />
            </Link>
          </Reveal>
        </div>
      </section>

      <ActionBar href={startHref()} label={ACTION} />
    </div>
  );
}
