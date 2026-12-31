import "@/app/pulse-standard.css";
import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor } from "@/content/seo-copy";
import { Trail } from "@/components/Trail";
import { InView } from "@/components/pulse/InView";
import { Portrait, portraitLinkLabel } from "@/components/pulse/Portrait";
import { PathFigure, type PathStep } from "@/components/pulse/standard/PathFigure";
import {
  crewCommitments,
  crewGates,
  standingConsequence,
  standingReview,
  passRateNote,
} from "@/content/process";
import { pageFrame } from "@/content/platform";
import { crewBeliefs } from "@/content/beliefs";
import { specialists } from "@/content/specialists";
import { diagnosticRubric } from "@/lib/careers/store";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";

export const metadata: Metadata = metadataFor("/standard");

/** The path in order: the five gates, then the review that never ends. */
const steps: PathStep[] = [
  ...crewGates.map((gate, index) => ({
    id: `gate-${Number(gate.n)}`,
    kind: "gate" as const,
    kicker: `Gate ${Number(gate.n)}`,
    title: gate.title,
    lead: gate.mechanism,
    facts: [
      { label: "What it costs us", text: gate.costs },
      { label: "What it proves", text: gate.proves, strong: true },
    ],
    more: index === 0 ? { href: "#rubric", label: "How Gate 0 is scored" } : undefined,
  })),
  {
    id: "review",
    kind: "review",
    kicker: "Every quarter, after the gates",
    short: "Every quarter",
    title: "Quarterly review",
    lead: standingReview,
    facts: [{ label: "Below the bar", text: standingConsequence, strong: true }],
  },
];

/** Where a commitment points back at this page, point at the step itself. */
const jumps: Record<string, string> = {
  "The standard": "#path",
  "Gate 4": "#gate-4",
};

export default function StandardPage() {
  return (
    <div className="bp-page bpg">
      <TrackOnMount event="standard.opened" props={{ surface: "standard" }} />

      <header className="bp-shell bpg-top">
        <Trail items={[{ name: "Standard" }]} path="/standard" />
        <div className="bpg-top-main">
          <p className="bp-label">Admission</p>
          <h1 className="bp-page-title bpg-title">
            Five gates. <em>Then a quarterly review.</em>
          </h1>
        </div>
        <p className="bpg-top-lede">{pageFrame.standard}</p>
        <dl className="bpg-sum">
          <div>
            <dt>{crewGates.length} gates</dt>
            <dd>in order, before anyone is client-facing</dd>
          </div>
          <div>
            <dt>Paid for by us</dt>
            <dd>never a candidate fee, at any stage</dd>
          </div>
          <div>
            <dt>Every quarter</dt>
            <dd>a review against real delivered work</dd>
          </div>
        </dl>
      </header>

      <section id="path" className="bp-shell bpg-path" aria-labelledby="path-title">
        <h2 id="path-title" className="bp-sr">
          The five gates, then the quarterly review
        </h2>
        <PathFigure steps={steps} />
      </section>

      <section className="bp-shell bpg-twelve" aria-labelledby="through">
        <div className="bpg-twelve-say">
          <h2 id="through" className="bpg-h2">
            Meet the professional network.
          </h2>
          <p>Explore studio profiles, independent practices and past associations.</p>
        </div>
        <div className="bpg-twelve-row">
          <ul className="bpg-people">
            {specialists.map((person) => (
              <li key={person.id}>
                <Link
                  href={`/team/${person.id}`}
                  title={`${person.name}, ${person.role}`}
                  aria-label={portraitLinkLabel(person)}
                >
                  <Portrait person={person} sizes="64px" />
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/team" className="bp-link">
            Meet the people
          </Link>
        </div>
      </section>

      {/* ── The Gate 0 rubric ── */}
      <div className="bp-under-cloud">
        <section id="rubric" className="bp-sheet bp-sheet-white bpg-rubric" aria-labelledby="rubric-title">
          <div className="bp-shell bpg-rubric-grid">
            <div className="bpg-rubric-head">
              <p className="bp-label">Gate 0 rubric</p>
              <h2 id="rubric-title" className="bp-display">
                Scored 0 to 3 on each line.
              </h2>
              <p className="bp-lede">{crewGates[0].proves}</p>
              <p className="bpg-rubric-note">{passRateNote}</p>
            </div>
            <table className="bpg-scores">
              <thead>
                <tr>
                  <th scope="col">Line</th>
                  <th scope="col">A 3 looks like</th>
                </tr>
              </thead>
              <tbody>
                {diagnosticRubric.map((item) => (
                  <tr key={item.key}>
                    <th scope="row">{item.label}</th>
                    <td>{item.looksLike}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ── Three commitments ── */}
      <div className="bp-under-white">
        <section className="bp-sheet bp-sheet-mist bpg-promises" aria-labelledby="commitments">
          <div className="bp-shell">
            <div className="bp-head">
              <h2 id="commitments" className="bp-display">
                Three commitments
              </h2>
            </div>
            <ul className="bpg-promise-list">
              {crewBeliefs.map((belief, index) => (
                <InView as="li" key={belief.statement} className="bpg-promise" delay={index * 80}>
                  <h3>{crewCommitments[index]}</h3>
                  <p>{belief.body}</p>
                  <p>{belief.example}</p>
                  {jumps[belief.lot] ? (
                    <a href={jumps[belief.lot]} className="bp-link bpg-jump">
                      {belief.lot}
                    </a>
                  ) : (
                    <Link href={belief.href} className="bp-link">
                      {belief.lot}
                    </Link>
                  )}
                </InView>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="bp-under-mist">
        <div className="bp-sheet bpg-close-wrap">
          <aside className="bp-shell bpg-close">
            <p className="bp-display bpg-close-say">
              The people who pass these gates are the ones on your Close.
            </p>
            <div className="bpg-close-go">
              <Link href="/start" className="bp-btn bp-btn-pulse">
                Start a project
                <span className="bp-btn-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
              <Link href="/team" className="bp-link">
                Meet the people
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
