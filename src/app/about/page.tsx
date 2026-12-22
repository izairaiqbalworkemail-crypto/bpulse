import "@/app/pulse-about.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { Faces } from "@/components/pulse/Faces";
import { InView } from "@/components/pulse/InView";
import { Portrait } from "@/components/pulse/Portrait";
import { Poster } from "@/components/pulse/Poster";
import { Voices } from "@/components/pulse/about/Voices";
import { Wall } from "@/components/pulse/about/Wall";
import { HandoverMark, ProcessMark } from "@/components/pulse/about/marks";
import {
  aboutBeliefs,
  aboutCrewLine,
  aboutNot,
  aboutOrigin,
  aboutStart,
  aboutWhere,
} from "@/content/about";
import { studioBeliefs } from "@/content/beliefs";
import { creditsFor, engagementCount, selectedWork } from "@/content/credits";
import { studio } from "@/content/studio";
import { pageFrame } from "@/content/platform";
import { findLot } from "@/content/lots";
import { getSpecialist } from "@/content/specialists";
import { brand } from "@/config/brand";

export const metadata: Metadata = buildMetadata({
  title: "About",
  description: pageFrame.about,
  path: "/about",
});

function firstSentence(text: string): [string, string] {
  const cut = text.indexOf(". ");
  if (cut === -1) return [text, ""];
  return [text.slice(0, cut + 1), text.slice(cut + 2)];
}

function capital(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function AboutPage() {
  const founder = getSpecialist("aneeb");
  const [, standardLine] = firstSentence(aboutCrewLine);
  const priceLine = pageFrame.pricing.split(". ").slice(2).join(". ");
  const [place, market, offset, ...terms] = aboutWhere;

  return (
    <div className="bp-page bpa bpa-page">
      <BreadcrumbJsonLd items={[{ name: "About", url: `${brand.url}/about` }]} />

      {/* ── Who we are: a statement, and everyone on the wall ── */}
      <header className="bp-shell bpa-top">
        <div className="bpa-top-say">
          <p className="bp-label">About {brand.legalName}</p>
          <h1 className="bp-page-title bpa-title">
            An independent engineering studio <em>in {studio.city}.</em>
          </h1>
          <p className="bpa-top-lede">
            Twelve named engineers, held to a published standard, working with companies in
            the US and EU.
          </p>
          <div className="bpa-top-acts">
            <Link href="/team" className="bp-btn bp-btn-pulse">
              Meet the people
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <Link href="/standard" className="bp-btn bp-btn-quiet">
              The standard
            </Link>
          </div>
        </div>
        <Wall />
      </header>

      {/* ── The engineers, in their own words ── */}
      <div className="bp-under-cloud">
        <section className="bp-sheet bp-sheet-white bpa-words" aria-labelledby="words">
          <div className="bp-shell">
            <div className="bp-head">
              <p className="bp-label">In their own words</p>
              <h2 id="words" className="bp-display">
                Twelve people, and the line each one works by
              </h2>
            </div>
            <Voices />
          </div>
        </section>
      </div>

      {/* ── How the studio works, each belief with somewhere to check it ── */}
      <div className="bp-under-white">
        <section className="bp-sheet bp-sheet-ink bpa-how" aria-labelledby="believe">
          <div className="bp-shell">
            <div className="bpa-how-head">
              <div className="bp-head">
                <p className="bp-label">How we work</p>
                <h2 id="believe" className="bp-display">
                  What we believe, and where to check it
                </h2>
              </div>
              <div className="bpa-open">
                <Link href="/standard">
                  <span className="bpa-open-say">{standardLine}</span>
                  <span className="bpa-open-go">The standard</span>
                </Link>
                <Link href="/pricing">
                  <span className="bpa-open-say">{priceLine}</span>
                  <span className="bpa-open-go">Pricing</span>
                </Link>
              </div>
            </div>

            <ul className="bpa-creed">
              {aboutBeliefs.map((belief, index) => {
                const lot = belief.href.startsWith("/work/")
                  ? findLot(belief.href.replace("/work/", ""))
                  : undefined;
                return (
                  <InView as="li" key={belief.statement} className="bpa-creed-row">
                    <h3 className="bpa-creed-say">{belief.statement}</h3>
                    <div className="bpa-creed-body">
                      <p>{studioBeliefs[index]?.body}</p>
                      <Link href={belief.href} className="bpa-proof">
                        {lot ? (
                          <span className="bpa-proof-art">
                            <Poster lot={lot} />
                          </span>
                        ) : (
                          <span className="bpa-proof-mark">
                            {belief.href.startsWith("/demo") ? <HandoverMark /> : <ProcessMark />}
                          </span>
                        )}
                        <span className="bpa-proof-text">
                          <span>{belief.proof}</span>
                          <span className="bpa-proof-go">{capital(belief.mark)}</span>
                        </span>
                      </Link>
                    </div>
                  </InView>
                );
              })}
            </ul>
          </div>
        </section>
      </div>

      {/* ── Selected work, and who built it ── */}
      <div className="bpa-under-ink">
        <div className="bp-sheet bpa-sheet-cloud">
          <section className="bp-shell bpa-work" aria-labelledby="work">
            <div className="bp-head-row">
              <div className="bp-head">
                <p className="bp-label">Selected work</p>
                <h2 id="work" className="bp-display">
                  What they built, and who built it
                </h2>
              </div>
              <Link href="/work" className="bp-link">
                All {engagementCount} projects
              </Link>
            </div>
            <div className="bpa-covers">
              {selectedWork.map((lot, index) => (
                <InView key={lot.slug} className="bpa-cover-slot" delay={index * 70}>
                  <Link href={`/work/${lot.slug}`} className="bpa-cover">
                    <span className="bpa-cover-art">
                      <Poster lot={lot} />
                    </span>
                    <span className="bpa-cover-text">
                      <span className="bpa-cover-title">{lot.client}</span>
                      <span className="bpa-cover-sum">{lot.summary}</span>
                      <span className="bpa-cover-by">
                        <Faces lot={lot} max={5} />
                        <span>
                          {creditsFor(lot)
                            .map((credit) => credit.person.name)
                            .join(", ")}
                        </span>
                      </span>
                    </span>
                  </Link>
                </InView>
              ))}
            </div>
          </section>

          {/* ── Working across time zones: the plain facts ── */}
          <section className="bp-shell" aria-labelledby="zones">
            <div className="bpa-zones">
              <div className="bpa-zones-say">
                <h2 id="zones" className="bp-label">
                  Working across time zones
                </h2>
                <p className="bpa-zones-line">
                  The studio is in <em>{place.fact}</em>, at {offset.fact}. We take work from the{" "}
                  {market.fact}: {offset.note}.
                </p>
              </div>
              <dl className="bpa-terms">
                {terms.map((row) => (
                  <div key={row.fact}>
                    <dt>{row.note}</dt>
                    <dd>{row.fact}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        </div>
      </div>

      {/* ── How it started: a note, signed ── */}
      <div className="bp-under-cloud">
        <section className="bp-sheet bp-sheet-mist bpa-note" aria-labelledby="started">
          <div className="bp-shell bpa-note-grid">
            <div className="bpa-note-who">
              <div className="bpa-note-frame">
                <Portrait person={founder} className="bpa-note-face" sizes="232px" />
              </div>
              <Link href="/team/aneeb" className="bpa-note-name">
                {aboutOrigin.signed}
              </Link>
              <span className="bpa-note-role">{founder.role}</span>
            </div>
            <div className="bpa-note-text">
              <h2 id="started" className="bp-label">
                How it started
              </h2>
              <p className="bpa-note-first">{aboutOrigin.body[0]}</p>
              {aboutOrigin.body.slice(1).map((para) => (
                <p key={para} className="bpa-note-rest">
                  {para}
                </p>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ── What the studio is not, and where to go from here ── */}
      <div className="bp-under-mist">
        <div className="bp-sheet bp-sheet-white">
          <section className="bp-shell bpa-not" aria-labelledby="not">
            <div className="bp-head">
              <h2 id="not" className="bp-display">
                What we are not
              </h2>
            </div>
            <ul className="bpa-nots">
              {aboutNot.map((line) => {
                const [say, rest] = firstSentence(line);
                return (
                  <li key={line}>
                    <h3>{say}</h3>
                    <p>{rest}</p>
                  </li>
                );
              })}
            </ul>
          </section>

          <nav className="bp-shell bpa-paths-wrap" aria-label="Where to go from here">
            <div className="bpa-paths">
              <Link href="/team" className="bpa-path">
                <span className="bpa-path-say">Meet the people</span>
                <span className="bpa-path-what">
                  Twelve public profiles, each with what that person has shipped.
                </span>
                <span className="bpa-path-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
              <Link href="/work" className="bpa-path">
                <span className="bpa-path-say">See the work</span>
                <span className="bpa-path-what">
                  All {engagementCount} projects, each with the people who built it.
                </span>
                <span className="bpa-path-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
              <Link href="/start" className="bpa-path bpa-path-main">
                <span className="bpa-path-say">Start a project</span>
                <span className="bpa-path-what">Three questions, no account, then a person.</span>
                <span className="bpa-path-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </div>
            <p className="bpa-read">
              <span>
                <b>{aboutStart.heading}</b> {aboutStart.line}
              </span>
              <Link href={aboutStart.href} className="bp-link">
                {aboutStart.label}
              </Link>
              <Link href="/contact" className="bp-link">
                Write to the studio
              </Link>
            </p>
          </nav>
        </div>
      </div>
    </div>
  );
}
