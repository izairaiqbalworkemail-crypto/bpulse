import Link from "next/link";
import type { Lot } from "@/content/types";
import { creditsFor, engagementCount, selectedWork } from "@/content/credits";
import { Faces } from "./Faces";
import { InView } from "./InView";
import { Poster } from "./Poster";

function host(url: string | undefined) {
  return (url ?? "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

/**
 * Figures shown on the homepage. Only where the client publishes the number
 * themselves, and always with where it came from.
 */
function figures(lot: Lot): { value: string; label: string }[] {
  if (lot.slug !== "sully") return [];
  return [
    { value: "450+", label: "healthcare organisations" },
    { value: "5M+", label: "clinical tasks run" },
  ].filter((figure) => lot.dataLines.some((row) => row.value.startsWith(figure.value)));
}

function Names({ lot }: { lot: Lot }) {
  const credits = creditsFor(lot);
  return (
    <span>
      {credits.map(({ person }, i) => (
        <span key={person.id}>
          <Link href={`/team/${person.id}`}>{person.name}</Link>
          {i < credits.length - 1 ? ", " : ""}
        </span>
      ))}
    </span>
  );
}

/**
 * Selected projects: one featured, three beside it. Each cover is an original
 * drawing; each project says what it is, our part, and who built it.
 */
export function Work() {
  const [feature, ...rest] = selectedWork;
  const numbers = figures(feature);

  return (
    <section id="work" className="bp-block bp-under-white" aria-labelledby="bp-work-title">
      <div className="bp-shell">
        <InView className="bp-head-row">
          <div className="bp-head">
            <p className="bp-label">Selected projects</p>
            <h2 id="bp-work-title" className="bp-display">
              Products in use, and the people who built them.
            </h2>
          </div>
          <Link href="/work" className="bp-link">
            All {engagementCount} projects
          </Link>
        </InView>

        <InView as="article" className="bp-feature">
          <Link href={`/work/${feature.slug}`} className="bp-feature-art" aria-label={feature.client}>
            <Poster lot={feature} />
          </Link>
          <div className="bp-feature-body">
            <div className="bp-chips">
              <span className="bp-chip bp-chip-mint">
                {feature.dataLines.find((row) => row.label === "Status")?.value}
              </span>
              <span className="bp-chip">
                {feature.dataLines.find((row) => row.label === "Constraint")?.value}
              </span>
            </div>
            <h3 className="bp-feature-title">
              <Link href={`/work/${feature.slug}`}>
                {feature.client}
              </Link>
            </h3>
            <p className="bp-feature-text">{feature.summary}</p>
            <p className="bp-feature-text">
              <strong>Our part.</strong> {feature.detail ?? feature.outcome}
            </p>
            {numbers.length > 0 ? (
              <div>
                <div className="bp-figures">
                  {numbers.map((figure) => (
                    <p key={figure.label} className="bp-figure">
                      <span className="bp-figure-value">{figure.value}</span>
                      <span className="bp-figure-label">{figure.label}</span>
                    </p>
                  ))}
                </div>
                <p className="bp-source" style={{ marginTop: 8 }}>
                  Client-reported on {host(feature.attribution.sourceUrl)}. Not audited by us.
                </p>
              </div>
            ) : null}
            <p className="bp-team">
              <Faces lot={feature} max={5} />
              <Names lot={feature} />
            </p>
          </div>
        </InView>

        <div className="bp-tiles">
          {rest.map((lot, i) => (
            <InView as="article" key={lot.slug} className="bp-tile" delay={i * 80}>
              <Link href={`/work/${lot.slug}`} className="bp-tile-art" aria-label={lot.client}>
                <Poster lot={lot} />
              </Link>
              <h3 className="bp-tile-title">
                <Link href={`/work/${lot.slug}`}>{lot.client}</Link>
              </h3>
              <p className="bp-tile-text">{lot.summary}</p>
              <p className="bp-team">
                <Faces lot={lot} />
                <Names lot={lot} />
              </p>
            </InView>
          ))}
        </div>
      </div>
    </section>
  );
}
