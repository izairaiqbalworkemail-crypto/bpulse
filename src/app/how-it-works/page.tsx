import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { InView } from "@/components/pulse/InView";
import { Portrait } from "@/components/pulse/Portrait";
import { offerRow, pathSteps } from "@/components/pulse/engage/offers";
import { Arrow, Head, Sits } from "@/components/pulse/engage/parts";
import { checkNoHandoff, checkRunner } from "@/content/check";
import { ladder } from "@/content/ladder";
import { guarantees, pageFrame } from "@/content/platform";
import { closeStages } from "@/content/process";
import { secondChair } from "@/content/second-chair";
import { getSpecialist } from "@/content/specialists";

export const metadata: Metadata = buildMetadata({
  title: "How it works",
  description: pageFrame.howItWorks,
  path: "/how-it-works",
});

type StageId = (typeof closeStages)[number]["id"];

/** Which published stages belong to each step, and who you talk to in it. */
const detail: Record<
  string,
  { stages: readonly StageId[]; who?: { id: string; line: string }; whoLine?: string }
> = {
  tell: {
    stages: ["read"],
    who: { id: checkRunner.id, line: "He reads it himself. A written reply within one business day." },
  },
  scope: {
    stages: ["session", "discovery", "nda", "scope"],
    who: { id: checkRunner.id, line: checkNoHandoff },
  },
  build: {
    stages: ["build", "handover"],
    whoLine: "The people who scoped it ship it.",
  },
  own: {
    stages: ["standing"],
    who: { id: secondChair.assignedId, line: secondChair.teachLine },
  },
};

const priceOf: Partial<Record<StageId, (typeof ladder)[number]["id"]>> = {
  read: "read",
  session: "session",
  discovery: "check",
  standing: "standing",
};

export default function HowItWorksPage() {
  return (
    <div className="bp-page bpe">
      <section className="bpe-hw-top" aria-labelledby="how-heading">
        <div className="bp-shell">
          <div className="bpe-hw-top-grid">
            <h1 id="how-heading" className="bp-page-title bpe-hw-title">
              A process <em>you can open.</em>
            </h1>
            <div className="bpe-hw-top-copy">
              <p className="bp-lede">{pageFrame.howItWorks}</p>
              <div className="bpe-actions">
                <Link href="/start" className="bp-btn bp-btn-pulse">
                  Start a project
                  <Arrow />
                </Link>
                <Link href="/pricing" className="bp-link">
                  Every published price
                </Link>
              </div>
            </div>
          </div>

          <ol className="bpe-hw-map" aria-label="The four steps">
            {pathSteps.map((step, index) => (
              <li key={step.id}>
                <a href={`#step-${step.id}`} className="bpe-hw-map-card">
                  <span className="bpe-hw-map-n" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="bpe-hw-map-title">{step.title}</span>
                  <span className="bpe-holds">
                    <span>You hold</span>
                    {step.holds}
                  </span>
                  <span className="bpe-hw-map-offers">
                    {step.offers.map((id) => {
                      const row = offerRow(id);
                      return (
                        <span key={id}>
                          <span>{row.name}</span>
                          <span>{row.price}</span>
                        </span>
                      );
                    })}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <ol className="bpe-hw-steps">
        {pathSteps.map((step, index) => {
          const info = detail[step.id];
          const person = info.who ? getSpecialist(info.who.id) : null;
          return (
            <li key={step.id} id={`step-${step.id}`} className="bpe-hw-step">
              <div className="bp-shell bpe-hw-grid">
                <header className="bpe-hw-side">
                  <p className="bpe-hw-count">
                    <span className="bpe-hw-map-n" aria-hidden="true">
                      {index + 1}
                    </span>
                    Step {index + 1} of {pathSteps.length}
                  </p>
                  <h2 className="bpe-h2">{step.title}</h2>
                  <p className="bpe-hw-body">{step.body}</p>
                  <p className="bpe-holds">
                    <span>You hold</span>
                    {step.holds}
                  </p>

                  <div className="bpe-hw-block">
                    <h3 className="bpe-hw-k">Who you talk to</h3>
                    {person ? (
                      <Link href={`/team/${person.id}`} className="bpe-hw-person">
                        <Portrait person={person} sizes="48px" className="bpe-hw-face" />
                        <span>
                          <span className="bpe-hw-name">{person.name}</span>
                          <span className="bpe-hw-role">{person.role}</span>
                        </span>
                      </Link>
                    ) : null}
                    <p className="bpe-hw-wholine">{info.who?.line ?? info.whoLine}</p>
                  </div>

                  <div className="bpe-hw-block">
                    <h3 className="bpe-hw-k">Which offer buys it</h3>
                    <ul className="bpe-hw-buys">
                      {step.offers.map((id) => {
                        const row = offerRow(id);
                        return (
                          <li key={id}>
                            <Link href={row.href}>
                              <span>{row.name}</span>
                              <span>{row.price}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </header>

                <div className="bpe-hw-stages">
                  {info.stages.map((id) => {
                    const stage = closeStages.find((item) => item.id === id)!;
                    const pricedId = priceOf[id];
                    const priced = pricedId ? offerRow(pricedId) : undefined;
                    return (
                      <InView as="article" key={id} id={`stage-${id}`} className="bpe-hw-stage">
                        <header className="bpe-hw-stage-head">
                          <h3 className="bpe-hw-stage-name">{stage.label}</h3>
                          {priced ? (
                            <p className="bpe-hw-stage-price">
                              <b>{priced.price}</b>
                              <span>{priced.meter}</span>
                            </p>
                          ) : null}
                        </header>
                        <p className="bpe-hw-happens">{stage.happens}</p>
                        <dl className="bpe-hw-facts">
                          <div>
                            <dt>You receive</dt>
                            <dd>{stage.receive}</dd>
                          </div>
                          <div>
                            <dt>You sign</dt>
                            <dd>{stage.sign}</dd>
                          </div>
                          <div>
                            <dt>You can see</dt>
                            <dd>{stage.see}</dd>
                          </div>
                        </dl>
                        <p className="bpe-hw-links">
                          {"href" in stage ? (
                            <Link href={stage.href} className="bp-link">
                              {stage.hrefLabel}
                            </Link>
                          ) : null}
                          {"demoHref" in stage ? (
                            <Link href={stage.demoHref} className="bpe-hw-sample">
                              <span className="bp-chip bp-chip-mist">Sample</span>
                              Open this view in the sample workspace
                            </Link>
                          ) : null}
                        </p>
                      </InView>
                    );
                  })}
                  {step.id === "build" ? (
                    <p className="bpe-hw-sample-note">
                      <span className="bp-chip bp-chip-mist">Sample</span>
                      <span>The sample workspace is a sample. {pageFrame.demo}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="bp-under-cloud">
        <section className="bpe-sec bp-sheet bp-sheet-white" aria-labelledby="guarantee-heading">
          <div className="bp-shell">
            <Head
              id="guarantee-heading"
              title="What the platform guarantees"
              lede="A promise is a sentence. A system is a link."
            />
            <ul className="bpe-hw-claims">
              {guarantees.map((row, index) => (
                <InView as="li" key={row.href} delay={index * 40}>
                  <Link href={row.href} className="bpe-hw-claim">
                    <span className="bpe-hw-claim-t">{row.claim}</span>
                    <span className="bpe-hw-claim-p">{row.proof}</span>
                    <span className="bpe-hw-claim-go">
                      {row.href.startsWith("/demo") ? (
                        <span className="bp-chip bp-chip-mist">Sample workspace</span>
                      ) : null}
                      <span className="bp-link">Where this is provable</span>
                    </span>
                  </Link>
                </InView>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="bp-under-white">
        <section className="bpe-cta bp-sheet bp-sheet-ink" aria-labelledby="how-close-heading">
          <div className="bp-shell">
            <div className="bpe-cta-grid">
              <h2 id="how-close-heading" className="bpe-room-title">
                {ladder.length} offers, all published.
              </h2>
              <div className="bpe-actions">
                <Link href="/start" className="bp-btn bp-btn-pulse">
                  Start a project
                  <Arrow />
                </Link>
                <Link href="/read" className="bp-btn bp-btn-quiet">
                  Get my free read
                </Link>
              </div>
            </div>
            <div className="bpe-room-foot">
              <Sits />
              <p className="bpe-sits-rule">
                <Link href="/first-slice" className="bpe-inline">
                  The First Slice
                </Link>{" "}
                is for an idea that needs to become real before it needs to become finished.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
