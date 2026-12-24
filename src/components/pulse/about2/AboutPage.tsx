import Link from "next/link";
import {
  aboutBeliefs,
  aboutNot,
  aboutOrigin,
  aboutStart,
  aboutWhat,
  aboutWhere,
} from "@/content/about";
import { findProject, projectStatusLabel } from "@/content/projects";
import { getSpecialist } from "@/content/specialists";
import { Trail } from "@/components/Trail";
import { Portrait } from "../Portrait";
import { directory } from "../people/portfolio";
import { ActionBar, Arrow } from "../people2/ActionBar";
import { Reveal } from "../people2/Reveal";
import { ACTION, startHref, teamHref } from "../people2/routes";
import page from "../people2/people.module.css";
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

  return (
    <div className={`bp-page ${page.page} ${s.about}`}>
      {/* ── First screen: what and where, with everyone in view ── */}
      <header className={`bp-shell ${s.hero}`}>
        <Trail items={[{ name: "About" }]} />
        <div className={s.heroSay}>
          <h1 className={page.h1}>
            {restOfHeading.reverse().join(" ")} <em>{city}.</em>
          </h1>
          <p className={page.lede}>{aboutWhat.dek}</p>
          <Link href={startHref()} className={page.go}>
            {ACTION} <Arrow />
          </Link>
        </div>
        <ul className={s.cluster} aria-label="The people in the studio’s network">
          {directory.map((person) => (
            <li key={person.id}>
              <Link href={teamHref(person.id)} aria-label={person.name}>
                <Portrait person={person} sizes="(max-width: 760px) 22vw, 150px" />
              </Link>
            </li>
          ))}
        </ul>
      </header>

      {/* ── Who runs it ── */}
      <section className={s.founder} aria-labelledby="runs">
        <div className={`bp-shell ${s.founderIn}`}>
          <Reveal className={s.founderFace}>
            <span className={s.founderPlate} aria-hidden="true" />
            <div className={s.founderFrame}>
              <Portrait person={founder} sizes="(max-width: 760px) 70vw, 400px" />
            </div>
          </Reveal>
          <Reveal className={s.founderSay}>
            <h2 id="runs" className={s.kicker}>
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
              <b>{aboutOrigin.signed}</b>
              <span>{founder.role}</span>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── Where: the working day across time zones ── */}
      <section className={`bp-shell ${s.section} ${s.where}`} aria-labelledby="where">
        <div className={s.whereSay}>
          <h2 id="where" className={page.h2}>
            {place.fact.split(",")[0]} time, <em>{offset.fact}</em>
          </h2>
          <p className={page.lede}>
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
            <path className={`${s.arc} ${s.arcUs}`} pathLength="1" d="M679.6 196C640 20 180 20 138.4 190" />
            <path className={`${s.arc} ${s.arcEu}`} pathLength="1" d="M679.6 196C660 110 480 110 458.2 190" />
            <circle className={s.home} cx="679.6" cy="220" r="15" />
            <circle className={s.homeRing} cx="679.6" cy="220" r="15" />
            <text className={s.zoneLabel} x="138.4" y="278" textAnchor="middle">US</text>
            <text className={s.zoneLabel} x="458.2" y="278" textAnchor="middle">Europe</text>
            <text className={s.zoneLabel} x="690" y="278" textAnchor="end">{place.fact.split(",")[0]}</text>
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

      {/* ── How it works with clients ── */}
      <section className={s.how} aria-labelledby="how">
        <div className={`bp-shell ${s.howIn}`}>
          <h2 id="how" className={page.h2}>
            How we work with clients
          </h2>
          <ul className={s.creed}>
            {aboutBeliefs.map((belief, n) => (
              <Reveal as="li" key={belief.statement} delay={n * 70}>
                <details name="belief" open={n === 0}>
                  <summary>
                    <span>{belief.statement}</span>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M10 4v12M4 10h12" />
                    </svg>
                  </summary>
                  <div className={s.proof}>
                    <p>{belief.proof}</p>
                    <Link href={belief.href}>
                      {checkLabel(belief.href, belief.mark)} <Arrow />
                    </Link>
                  </div>
                </details>
              </Reveal>
            ))}
          </ul>
          <p className={s.studyNote}>
            A study describes an engineering pattern. It does not say the studio
            delivered for that company.
          </p>
        </div>
      </section>

      {/* ── What the studio is not ── */}
      <section className={`bp-shell ${s.section} ${s.not}`} aria-labelledby="not">
        <h2 id="not" className={page.h2}>
          What we are <em>not</em>
        </h2>
        <ul className={s.nots}>
          {aboutNot.map((line, n) => {
            const [say, rest] = firstSentence(line);
            const bare = say.replace(/^We are not /, "").replace(/\.$/, "");
            const subject = bare.charAt(0).toUpperCase() + bare.slice(1);
            return (
              <Reveal as="li" key={line} delay={n * 90}>
                <h3>
                  <span className="bp-sr">We are not </span>
                  <span className={s.struck}>{subject}</span>
                </h3>
                <p>{rest}</p>
              </Reveal>
            );
          })}
        </ul>
      </section>

      {/* ── One action ── */}
      <section className={s.close} aria-labelledby="about-close">
        <div className={`bp-shell ${s.closeIn}`}>
          <Reveal className={s.closeSay}>
            <h2 id="about-close" className={page.h2}>
              Tell us what you’re building.
            </h2>
            <Link href={startHref()} className={`${page.go} ${page.goLight}`}>
              {ACTION} <Arrow />
            </Link>
          </Reveal>
          <Link href={aboutStart.href} className={s.read}>
            <b>{aboutStart.heading}</b>
            <span>{aboutStart.line}</span>
            <Arrow />
          </Link>
        </div>
      </section>

      <ActionBar href={startHref()} label={ACTION} />
    </div>
  );
}
