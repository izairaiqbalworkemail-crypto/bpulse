import "@/app/pulse-mission.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbJsonLd, ServiceJsonLd } from "@/lib/JsonLd";
import {
  allMissionsWithPrice,
  missionBySlug,
  missionWithPrice,
  missions,
} from "@/content/missions";
import { CapabilityDetail } from "@/components/pulse/caps2/CapabilityDetail";
import {
  capabilities,
  findCapability,
  offerForCapability,
} from "@/content/capabilities";
import { capabilitySeo, metadataFor, missionSeo } from "@/content/seo-copy";
import { creditsFor } from "@/content/credits";
import { getLot } from "@/content/lots";
import { pageFrame } from "@/content/platform";
import { brand } from "@/config/brand";
import { offer } from "@/content/offer";
import { ladder } from "@/content/ladder";
import { signalsOfIds } from "@/content/signals";
import { InView } from "@/components/pulse/InView";
import { Portrait } from "@/components/pulse/Portrait";
import { Poster } from "@/components/pulse/Poster";
import { Faces } from "@/components/pulse/Faces";
import { BuyBar } from "@/components/pulse/mission/BuyBar";
import { MissionArt } from "@/components/pulse/mission/MissionArt";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [
    ...missions.map((m) => ({ slug: m.slug })),
    ...capabilities.map((c) => ({ slug: c.id })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cap = findCapability(slug);
  if (cap) return metadataFor(cap.href);
  const mission = missionBySlug(slug);
  if (!mission) return notFound();
  return metadataFor(`/missions/${mission.slug}`, {
    image: `/missions/${mission.slug}/opengraph-image`,
  });
}

function Tick() {
  return (
    <svg
      viewBox="0 0 30 30"
      className="bpm-tick"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="15" cy="15" r="15" />
      <path d="M9.2 15.6l3.9 3.9 7.9-8.6" />
    </svg>
  );
}

function names(list: readonly string[]) {
  if (list.length < 2) return list.join("");
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

export default async function MissionPage({ params }: Props) {
  const { slug } = await params;
  const cap = findCapability(slug);
  // A capability id takes the capability page. An engagement slug keeps the page below.
  if (cap)
    return (
      <>
        <BreadcrumbJsonLd
          items={[
            { name: "Capabilities", url: `${brand.url}/missions` },
            { name: cap.need, url: brand.url + cap.href },
          ]}
        />
        <ServiceJsonLd
          name={cap.need}
          description={cap.involves}
          price={offerForCapability(cap.id).price.replace(/[$,]/g, "")}
          path={cap.href}
          serviceType={capabilitySeo(cap).title}
        />
        <CapabilityDetail cap={cap} />
      </>
    );
  const mission = missionWithPrice(slug);
  if (!mission) notFound();

  const cases = mission.proof.map((lotSlug) => getLot(lotSlug));
  const conditions = signalsOfIds(mission.signals);
  const check = `$${offer.check.price.toLocaleString("en-US")}`;
  const startHref = `/start?mission=${mission.slug}`;
  const terms = `${mission.ladder.name} · ${mission.ladder.meter}`;

  const all = allMissionsWithPrice();
  const index = all.findIndex((item) => item.slug === mission.slug);
  const around = [
    { way: "Previous", item: all[(index - 1 + all.length) % all.length] },
    { way: "Next", item: all[(index + 1) % all.length] },
  ];

  return (
    <div className="bp-page bpm">
      <BreadcrumbJsonLd
        items={[
          { name: "Missions", url: `${brand.url}/missions` },
          { name: mission.name, url: `${brand.url}/missions/${mission.slug}` },
        ]}
      />
      <ServiceJsonLd
        name={mission.name}
        description={mission.problem}
        price={mission.ladder.price}
        path={`/missions/${mission.slug}`}
        serviceType={missionSeo(mission).title}
      />

      {/* ── The offer in one glance ── */}
      <header className="bp-shell bpm-hero">
        <div className="bpm-hero-text">
          <nav className="bpm-crumb" aria-label="Breadcrumb">
            <Link href="/missions">Capabilities</Link>
            <span aria-hidden="true">/</span>
            <span>{mission.category}</span>
          </nav>
          <h1 className="bp-page-title bpm-title">
            <span className="bpm-title-name">{mission.name}</span>
            <span>{mission.problem}</span>
          </h1>
          <p className="bpm-dek">{mission.dek}</p>
          {slug === "ship-the-last-twenty" && (
            <Link className="bp-label mt-4 inline-block" href="/vibe-code-cleanup">
              Launching an AI-built product? See Vibe Code Cleanup →
            </Link>
          )}

          <div id="start" className="bpm-offer">
            <div>
              <p className="bpm-offer-price">{mission.ladder.price}</p>
              <p className="bpm-offer-terms">
                <Link href={mission.ladder.href + "?mission=" + mission.slug}>
                  {mission.ladder.name}
                </Link>{" "}
                · {mission.ladder.meter}
              </p>
            </div>
            <div className="bpm-offer-act">
              <Link href={startHref} className="bp-btn bp-btn-pulse">
                Start this
                <span className="bp-btn-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
              <Link
                href={`/read?mission=${mission.slug}`}
                className="bpm-offer-alt"
              >
                Or get a free read first
              </Link>
            </div>
          </div>
        </div>

        <div className="bpm-hero-art">
          <MissionArt slug={mission.slug} />
          <Link href="#who" className="bpm-crew">
            <span className="bpm-crew-faces">
              {mission.people.map((person) => (
                <Portrait key={person.id} person={person} sizes="44px" />
              ))}
            </span>
            <span className="bpm-crew-text">
              Related profiles
              <strong>
                {names(mission.people.map((person) => person.name))}
              </strong>
            </span>
          </Link>
        </div>
      </header>

      <div className="bp-shell bpm-body">
        <div className="bpm-main">
          {/* ── What you walk away with ── */}
          <section id="outcomes" aria-labelledby="outcomes-h">
            <InView className="bpm-sec-head">
              <h2 id="outcomes-h" className="bpm-h2">
                What you walk away with
              </h2>
              <p className="bpm-note">
                It lands in your repository. Named before we start, so it can be
                refused.
              </p>
            </InView>
            <InView as="div">
              <ul className="bpm-gets">
                {mission.deliverables.map((item) => (
                  <li key={item}>
                    <Tick />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </InView>
          </section>

          {/* ── How you know it worked ── */}
          <section id="acceptance" aria-labelledby="acceptance-h">
            <InView className="bpm-proof">
              <h2 id="acceptance-h" className="bpm-h2">
                How you know it worked
              </h2>
              <p className="bpm-note">
                Written before the work, not after. If we cannot state how you
                will judge it, we cannot estimate it.
              </p>
              <ol className="bpm-steps">
                {mission.acceptance.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </InView>
          </section>

          {/* ── Relevant expertise ── */}
          <section id="who" aria-labelledby="who-h">
            <InView className="bpm-sec-head">
              <h2 id="who-h" className="bpm-h2">
                Relevant expertise
              </h2>
              <p className="bpm-note">
                We confirm project staffing separately. Independent
                professionals collaborate by agreement.
              </p>
            </InView>
            <ul
              className={
                mission.engineers.length === 1
                  ? "bpm-people bpm-people-one"
                  : "bpm-people"
              }
            >
              {mission.engineers.map((entry, i) => {
                const person = mission.people.find((p) => p.id === entry.id);
                if (!person) return null;
                return (
                  <InView as="li" key={entry.id} delay={i * 80}>
                    <Link href={`/team/${person.id}`} className="bpm-person">
                      <Portrait
                        person={person}
                        sizes="(max-width: 700px) 104px, 148px"
                        className="bpm-person-face"
                      />
                      <span className="bpm-person-text">
                        <span className="bpm-person-name">{person.name}</span>
                        <span className="bpm-person-role">{person.role}</span>
                        <span className="bpm-person-why">{entry.why}</span>
                      </span>
                    </Link>
                  </InView>
                );
              })}
            </ul>
          </section>

          {/* ── Related engineering studies ── */}
          <section id="evidence" aria-labelledby="evidence-h">
            {cases.length > 0 ? (
              <>
                <InView className="bpm-sec-head">
                  <h2 id="evidence-h" className="bpm-h2">
                    Related engineering studies
                  </h2>
                  <p className="bpm-note">
                    Explore the design decisions involved in similar systems.
                  </p>
                </InView>
                <ul
                  className={
                    cases.length === 1 ? "bpm-cases bpm-cases-one" : "bpm-cases"
                  }
                >
                  {cases.map((lot, i) => {
                    const credits = creditsFor(lot);
                    return (
                      <InView
                        as="li"
                        key={lot.slug}
                        className="bpm-case"
                        delay={i * 80}
                      >
                        <Link
                          href={`/work/${lot.slug}`}
                          className="bpm-case-cover"
                          aria-label={`${lot.client}: read the case`}
                        >
                          <Poster lot={lot} />
                        </Link>
                        <div>
                          <h3 className="bpm-case-name">
                            <Link href={`/work/${lot.slug}`}>{lot.client}</Link>
                          </h3>
                          <p className="bpm-case-line">{lot.outcome}</p>
                          {cases.length === 1 ? (
                            <p className="bpm-case-cond">
                              <strong>The condition.</strong> {lot.condition}
                            </p>
                          ) : null}
                          <div className="bpm-case-foot">
                            {credits.length > 0 ? (
                              <span className="bpm-case-credits">
                                <Faces lot={lot} max={5} />
                                <span>
                                  {credits
                                    .map(({ person }) => person.name)
                                    .join(", ")}
                                </span>
                              </span>
                            ) : null}
                            <Link
                              href={`/work/${lot.slug}`}
                              className="bp-link"
                            >
                              Read the case
                            </Link>
                          </div>
                        </div>
                      </InView>
                    );
                  })}
                </ul>
              </>
            ) : (
              <InView className="bpm-none">
                <span className="bpm-none-frame" aria-hidden="true" />
                <div>
                  <h2 id="evidence-h" className="bpm-h2">
                    No client has bought this mission yet.
                  </h2>
                  <p>
                    There is no case on file, and we do not pretend there is.
                    The proof for this mission is the published criteria we
                    admit people on, not a client story.
                  </p>
                </div>
              </InView>
            )}
          </section>

          {/* ── The detail, one line of each always showing ── */}
          <section id="detail" aria-labelledby="detail-h">
            <InView className="bpm-sec-head">
              <h2 id="detail-h" className="bpm-h2">
                Before you decide
              </h2>
              <p className="bpm-note">
                What we need, what we refuse, and where this offer stops being
                the right one.
              </p>
            </InView>
            <div className="bpm-folds">
              <details className="bpm-fold">
                <summary>
                  <span className="bpm-fold-title">What we need from you</span>
                  <span className="bpm-fold-peek">
                    {mission.prerequisites[0]}
                  </span>
                  <span className="bpm-fold-sign" aria-hidden="true" />
                </summary>
                <ul className="bpm-fold-body">
                  {mission.prerequisites.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>

              <details className="bpm-fold">
                <summary>
                  <span className="bpm-fold-title">What we will not do</span>
                  <span className="bpm-fold-peek">{mission.boundaries[0]}</span>
                  <span className="bpm-fold-sign" aria-hidden="true" />
                </summary>
                <ul className="bpm-fold-body bpm-fold-no">
                  {mission.boundaries.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>

              <details className="bpm-fold">
                <summary>
                  <span className="bpm-fold-title">
                    The conditions it addresses
                  </span>
                  <span className="bpm-fold-peek">{conditions[0]?.says}</span>
                  <span className="bpm-fold-sign" aria-hidden="true" />
                </summary>
                <ul className="bpm-fold-body">
                  {conditions.map((item) => (
                    <li key={item.id}>{item.says}</li>
                  ))}
                </ul>
              </details>

              <details id="not-proven" className="bpm-fold bpm-fold-honest">
                <summary>
                  <span className="bpm-fold-title">
                    What we could not prove
                  </span>
                  <span className="bpm-fold-peek">{mission.notProven}</span>
                  <span className="bpm-fold-sign" aria-hidden="true" />
                </summary>
                <div className="bpm-fold-body">
                  <p>{mission.notProven}</p>
                </div>
              </details>

              <details id="wrong-fit" className="bpm-fold bpm-fold-honest">
                <summary>
                  <span className="bpm-fold-title">
                    The honest reason not to buy
                  </span>
                  <span className="bpm-fold-peek">{mission.wrongFit}</span>
                  <span className="bpm-fold-sign" aria-hidden="true" />
                </summary>
                <div className="bpm-fold-body">
                  <p>{mission.wrongFit}</p>
                  <p>
                    Not sure this is your problem? The Read names it free.{" "}
                    <Link
                      href={`/read?mission=${mission.slug}`}
                      className="bpm-text-link"
                    >
                      Get my free read
                    </Link>{" "}
                    or{" "}
                    <Link
                      href={`/check?mission=${mission.slug}`}
                      className="bpm-text-link"
                    >
                      reserve the Check · {check}
                    </Link>
                    .
                  </p>
                </div>
              </details>
            </div>
          </section>
        </div>

        {/* ── The offer, beside the page while you read ── */}
        <aside className="bpm-rail" aria-label="This offer">
          <div className="bpm-rail-card">
            <div className="bpm-rail-top">
              <span className="bpm-rail-art">
                <MissionArt slug={mission.slug} />
              </span>
              <p>
                <span className="bpm-rail-name">{mission.name}</span>
                <br />
                <span className="bpm-rail-kind">{mission.category}</span>
              </p>
            </div>
            <div>
              <p className="bpm-rail-price">{mission.ladder.price}</p>
              <p className="bpm-rail-terms">{terms}</p>
            </div>
            <Link href={startHref} className="bp-btn bp-btn-pulse">
              Start this
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <p className="bpm-rail-alt">
              A published price, not a quote.{" "}
              <Link href="#pricing">How the price works</Link>
            </p>
          </div>
          <nav className="bpm-jump" aria-label="On this page">
            <a href="#outcomes">What you walk away with</a>
            <a href="#acceptance">How you know it worked</a>
            <a href="#who">Relevant expertise</a>
            <a href="#evidence">Related engineering studies</a>
            <a href="#detail">Before you decide</a>
            <a href="#pricing">Pricing</a>
          </nav>
        </aside>
      </div>

      <div className="bpm-under">
        <div className="bp-sheet bp-sheet-white">
          {/* ── Pricing, explained ── */}
          <section
            id="pricing"
            className="bp-shell bpm-pricing"
            aria-labelledby="pricing-h"
          >
            <div className="bpm-pricing-grid">
              <InView>
                <h2 id="pricing-h" className="bp-label">
                  What it costs
                </h2>
                <p
                  className={
                    mission.ladder.price.length > 10
                      ? "bpm-pricing-price bpm-pricing-price-long"
                      : "bpm-pricing-price"
                  }
                >
                  {mission.ladder.price}
                </p>
                <p className="bpm-pricing-as">
                  Bought as {mission.ladder.name} · {mission.ladder.meter}
                </p>
                <div className="bpm-pricing-act">
                  <Link href={startHref} className="bp-btn bp-btn-pulse">
                    Start this
                    <span className="bp-btn-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                  <Link
                    href={mission.ladder.href + "?mission=" + mission.slug}
                    className="bp-link"
                  >
                    About {mission.ladder.name}
                  </Link>
                </div>
              </InView>

              <InView delay={80}>
                <dl className="bpm-facts">
                  <div>
                    <dt>What that buys</dt>
                    <dd>{mission.ladder.body}</dd>
                  </div>
                  <div>
                    <dt>How long</dt>
                    <dd>{mission.duration}</dd>
                  </div>
                  <div>
                    <dt>Credit and terms</dt>
                    <dd>{mission.ladder.credit}</dd>
                  </div>
                </dl>
                <p className="bpm-quote">
                  <strong>
                    The price above is the published price for this mission, not
                    a quote.
                  </strong>{" "}
                  The number for your matter is written before any code, and
                  only after a Check has read the repository.{" "}
                  {pageFrame.pricing}
                </p>
              </InView>
            </div>

            <InView>
              <ul className="bpm-scale" aria-label="Every published price">
                {ladder.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={
                        item.id === mission.ladder.id ? "true" : undefined
                      }
                    >
                      <span className="bpm-scale-name">{item.name}</span>
                      <span className="bpm-scale-price">{item.price}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="bpm-quote">
                <Link href="/pricing" className="bp-link">
                  See every published price
                </Link>
              </p>
            </InView>
          </section>

          {/* ── Previous and next ── */}
          <nav className="bp-shell bpm-around" aria-labelledby="around-h">
            <div className="bpm-around-head">
              <h2 id="around-h" className="bpm-h2">
                Other problems we take
              </h2>
              <Link href="/missions" className="bp-link">
                All capabilities
              </Link>
            </div>
            <ul className="bpm-around-list">
              {around.map(({ way, item }) => (
                <li key={way}>
                  <Link href={`/missions/${item.slug}`} className="bpm-turn">
                    <span className="bpm-turn-art">
                      <MissionArt slug={item.slug} />
                    </span>
                    <span className="bpm-turn-text">
                      <span className="bpm-turn-way">{way}</span>
                      <span className="bpm-turn-problem">{item.problem}</span>
                      <span className="bpm-turn-name">
                        {item.name} · {item.ladder.price}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* ── The Read first, then the Check ── */}
          <section
            id="bpm-end"
            className="bp-shell bpm-end"
            aria-label="The Read"
          >
            <div className="bpm-end-in">
              <div>
                <p className="bpm-end-label">The Read · Free</p>
                <p className="bpm-end-line">
                  Not sure which mission? The Read names it for free.
                </p>
              </div>
              <div className="bpm-end-act">
                <Link
                  href={`/read?mission=${mission.slug}`}
                  className="bp-btn bp-btn-pulse"
                >
                  Get my free read
                  <span className="bp-btn-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
                <Link
                  href={`/check?mission=${mission.slug}`}
                  className="bpm-end-alt"
                >
                  Or reserve the Check · {check}
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      <BuyBar
        href={startHref}
        name={mission.name}
        price={mission.ladder.price}
        terms={terms}
        watch={["start", "bpm-end"]}
      />
    </div>
  );
}
