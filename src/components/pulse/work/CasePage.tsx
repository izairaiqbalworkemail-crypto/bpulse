import Link from "next/link";
import type { Lot } from "@/content/types";
import { figureDisclaimer } from "@/content/lots";
import { stagesForLot } from "@/content/catalogue";
import { getSpecialist } from "@/content/specialists";
import { InView } from "@/components/pulse/InView";
import { Poster } from "@/components/pulse/Poster";
import { PersonCard, WorkCta } from "./parts";
import { facetsOf } from "./facets";
import {
  caseCredits,
  figuresOf,
  host,
  lineOf,
  nextCase,
  particularsOf,
  previousCase,
  split,
  statusOf,
} from "./data";

/** The one published review that names its author and is about this product. */
function reviewFor(lot: Lot) {
  if (lot.slug !== "mythos-archive") return null;
  return (
    getSpecialist("fizza").reviews?.find((r) => r.name === "Robby Struthers") ?? null
  );
}

function Neighbour({ lot, way }: { lot: Lot; way: "Previous" | "Next" }) {
  return (
    <Link href={`/work/${lot.slug}`} className={`bpw-nb bpw-nb-${way.toLowerCase()}`}>
      <span className="bpw-nb-art">
        <Poster lot={lot} />
      </span>
      <span className="bpw-nb-text">
        <span className="bpw-nb-way">
          {way === "Previous" ? <span aria-hidden="true">← </span> : null}
          {way} project
          {way === "Next" ? <span aria-hidden="true"> →</span> : null}
        </span>
        <span className="bpw-nb-name">{lot.client}</span>
        <span className="bpw-nb-kind">{lot.title}</span>
      </span>
    </Link>
  );
}

/**
 * One project, told as a product story: the cover and what it is, where it
 * was when we started and what shipped, our part, the people, and then
 * exactly what is documented and what is not.
 */
export function CasePage({ lot }: { lot: Lot }) {
  const credits = caseCredits(lot);
  const status = statusOf(lot);
  const tag = figureDisclaimer(lot);
  const figures = figuresOf(lot);
  const particulars = particularsOf(lot);
  const stages = stagesForLot(lot.slug);
  const hasRail = stages.some((stage) => stage.status !== "upcoming");
  const highlights = lot.highlights ?? [];
  const review = reviewFor(lot);
  const sourceHost = host(lot.attribution.sourceUrl);
  const stackLine = lineOf(lot, "Stack");
  const platformLine = lineOf(lot, "Platform");
  const constraint = lineOf(lot, "Constraint");
  const tech = [...split(platformLine), ...split(stackLine)];
  const contribution = facetsOf(lot.slug).contribution;
  // Our part in a sentence: the detail on file, else the lead's own line.
  const partLine = lot.detail ?? credits[0]?.line ?? null;
  const hasPart = Boolean(partLine) || contribution.length > 0 || highlights.length > 0 || particulars.length > 0 || hasRail;

  return (
    <div className="bp-page bpw bpw-case">
      {/* ── Header: the cover, and what the product is ── */}
      <header className="bpw-case-top">
        <div className="bp-shell">
          <Link href="/work" className="bpw-back">
            <span aria-hidden="true">←</span> All work
          </Link>
          <div className="bpw-case-grid">
            <div className="bpw-case-intro">
              <p className="bpw-case-kind">{lot.title}</p>
              <h1 className="bp-page-title bpw-case-title">
                <span className="bp-page-title-in">{lot.client}</span>
              </h1>
              <p className="bp-lede bpw-case-lede">{lot.summary}</p>
              <div className="bp-chips bpw-case-chips">
                {status ? <span className="bp-chip bp-chip-mint">{status}</span> : null}
                {constraint ? <span className="bp-chip bp-chip-mist">{constraint}</span> : null}
                {tech.map((item) => (
                  <span key={item} className="bp-chip">
                    {item}
                  </span>
                ))}
              </div>
              <div className="bpw-case-actions">
                {lot.clientUrl ? (
                  <a
                    href={lot.clientUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bp-btn bp-btn-quiet"
                  >
                    {host(lot.clientUrl)}
                    <span aria-hidden="true">↗</span>
                    <span className="bp-sr"> (public site, opens in a new tab)</span>
                  </a>
                ) : null}
                {tag ? <span className="bpw-tag">{tag}</span> : null}
              </div>
            </div>
            <div className="bpw-case-art">
              <Poster lot={lot} />
            </div>
          </div>
        </div>
      </header>

      {/* ── The story: where it was, then what shipped ── */}
      <section className="bpw-story" aria-labelledby="bpw-story-title">
        <div className="bp-shell">
          <h2 id="bpw-story-title" className="bp-sr">
            Where it was when we started, and what shipped
          </h2>
          <div className="bpw-story-grid">
            <InView className="bpw-step bpw-step-from">
              <p className="bpw-step-label">When we started</p>
              <p className="bpw-step-state">
                {lot.grade.label}
                {lot.grade.date ? <span>{lot.grade.date}</span> : null}
              </p>
              <p className="bpw-step-text">{lot.condition}</p>
            </InView>
            <span className="bpw-story-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                <path d="M4 12h15M13 6l6 6-6 6" />
              </svg>
            </span>
            <InView className="bpw-step bpw-step-to" delay={120}>
              <p className="bpw-step-label">What shipped</p>
              {status ? <p className="bpw-step-state">{status}</p> : null}
              <p className="bpw-step-text">{lot.outcome}</p>
            </InView>
          </div>

          {review ? (
            <InView as="figure" className="bpw-quote">
              <blockquote>
                <p>&ldquo;{review.quote}&rdquo;</p>
              </blockquote>
              <figcaption>
                {review.name}, {review.role}
              </figcaption>
            </InView>
          ) : null}
        </div>
      </section>

      {/* ── Our part ── */}
      {hasPart ? (
        <section className="bpw-part bp-sheet bp-sheet-white" aria-labelledby="bpw-part-title">
          <div className="bp-shell bpw-part-grid">
            <InView as="header" className="bpw-part-head">
              <h2 id="bpw-part-title" className="bp-display bpw-h2">
                Our part
              </h2>
              {partLine ? <p className="bpw-part-detail">{partLine}</p> : null}
              {contribution.length > 0 ? (
                <ul className="bp-chips bpw-part-chips" aria-label="Type of contribution">
                  {contribution.map((item) => (
                    <li key={item} className="bp-chip">
                      {item}
                    </li>
                  ))}
                </ul>
              ) : null}
              {highlights.length > 0 ? (
                <ul className="bp-chips bpw-part-chips" aria-label="Highlights">
                  {highlights.map((item) => (
                    <li key={item} className="bp-chip bp-chip-mist">
                      {item}
                    </li>
                  ))}
                </ul>
              ) : null}
            </InView>

            <InView className="bpw-part-side" delay={100}>
              {particulars.length > 0 ? (
                <dl className="bpw-spec">
                  {particulars.map((row) => (
                    <div key={row.label}>
                      <dt>{row.label}</dt>
                      <dd>{row.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              {hasRail ? (
                <div className="bpw-rail">
                  <p className="bpw-rail-label">How far this engagement went</p>
                  <ol>
                    {stages.map((stage) => (
                      <li key={stage.id} className={`bpw-stage bpw-stage-${stage.status}`}>
                        <span className="bpw-stage-mark" aria-hidden="true" />
                        <span className="bpw-stage-label">{stage.label}</span>
                        {stage.status === "current" ? (
                          <span className="bp-sr"> (furthest stage reached)</span>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </InView>
          </div>
        </section>
      ) : null}

      {/* ── The team ── */}
      <section
        className={hasPart ? "bpw-team bpw-team-white" : "bpw-team"}
        aria-labelledby="bpw-team-title"
      >
        <div className="bp-shell">
          <InView className="bp-head">
            <h2 id="bpw-team-title" className="bp-display bpw-h2">
              {credits.length === 1 ? "Who built it" : "The team that built it"}
            </h2>
          </InView>
          <ul className={credits.length <= 2 ? "bpw-people bpw-people-few" : "bpw-people"}>
            {credits.map((credit, index) => (
              <InView as="li" key={credit.person.id} delay={index * 60}>
                <PersonCard credit={credit} />
              </InView>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Figures, sources and limits ── */}
      <section className="bpw-proof bp-sheet bp-sheet-mist" aria-labelledby="bpw-proof-title">
        <div className="bp-shell bpw-proof-grid">
          <InView as="header" className="bpw-proof-head">
            <h2 id="bpw-proof-title" className="bp-display bpw-h2">
              {figures.length > 0 ? "Figures, and where they come from" : "What we can and cannot claim"}
            </h2>
            {figures.length > 0 ? (
              <>
                <div className="bp-figures bpw-proof-figures">
                  {figures.map((figure) => (
                    <p key={figure.label} className="bp-figure">
                      <span className="bp-figure-value">{figure.value}</span>
                      <span className="bp-figure-label">{figure.label}</span>
                    </p>
                  ))}
                </div>
                <p className="bpw-proof-source">
                  Client-reported on{" "}
                  <a href={lot.attribution.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {sourceHost}
                  </a>
                  . Not audited by us.
                </p>
              </>
            ) : tag ? (
              <p className="bpw-proof-source">
                No figures are shown for this project. Its details are{" "}
                <span className="bpw-tag">{tag}</span>.
              </p>
            ) : null}
          </InView>

          {lot.limits && lot.limits.length > 0 ? (
            <InView className="bpw-limits" delay={100}>
              <h3 className="bpw-limits-title">Limits</h3>
              <ul>
                {lot.limits.map((limit) => (
                  <li key={limit}>{limit}</li>
                ))}
              </ul>
            </InView>
          ) : null}
        </div>
      </section>

      {/* ── Previous and next ── */}
      <nav className="bpw-neighbours" aria-label="More projects">
        <div className="bp-shell bpw-neighbours-grid">
          <Neighbour lot={previousCase(lot)} way="Previous" />
          <Neighbour lot={nextCase(lot)} way="Next" />
        </div>
      </nav>

      <WorkCta
        title="Your project could be the next one here."
        text="It starts with a free written read of what you are building, from a senior engineer."
      />
    </div>
  );
}
