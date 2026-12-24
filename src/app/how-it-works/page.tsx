import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { offerRow, pathSteps } from "@/components/pulse/engage/offers";
import { Closing, Money, cx, toneClass, type Tone } from "@/components/pulse/pricing2/parts";
import p from "@/components/pulse/pricing2/p2.module.css";
import { StageArt, type StageArtId } from "@/components/pulse/engage2/art";
import { Journey, StickyBar } from "@/components/pulse/engage2/client";
import { Block, Go, Page, PersonChip } from "@/components/pulse/engage2/parts";
import s from "@/components/pulse/engage2/e2.module.css";
import { checkNoHandoff, checkRunner } from "@/content/check";
import type { ladder } from "@/content/ladder";
import { guarantees, pageFrame } from "@/content/platform";
import { closeStages } from "@/content/process";
import { secondChair } from "@/content/second-chair";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { getSpecialist } from "@/content/specialists";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = metadataFor("/how-it-works");

const copy = seoCopy["/how-it-works"];
const action = { href: "/read", label: "Get a free project review" };

type StageId = (typeof closeStages)[number]["id"];

/** Which published stages belong to each step, who you talk to in it, and its colour. */
const detail: Record<
  string,
  { stages: readonly StageId[]; tone: Tone; art: StageArtId; who?: string; line: string }
> = {
  tell: {
    stages: ["read"],
    tone: "blue",
    art: "read",
    who: checkRunner.id,
    line: "He reads it himself. A written reply within one business day.",
  },
  scope: {
    stages: ["session", "discovery", "nda", "scope"],
    tone: "mist",
    art: "scope",
    who: checkRunner.id,
    line: checkNoHandoff,
  },
  build: {
    stages: ["build", "handover"],
    tone: "ink",
    art: "build",
    line: "The people who scoped it ship it.",
  },
  own: {
    stages: ["standing"],
    tone: "mint",
    art: "standing",
    who: secondChair.assignedId,
    line: secondChair.teachLine,
  },
};

const priceOf: Partial<Record<StageId, (typeof ladder)[number]["id"]>> = {
  read: "read",
  session: "session",
  discovery: "check",
  standing: "standing",
};

/** Every stage in order, with the step it belongs to. */
const order = pathSteps.flatMap((step) =>
  detail[step.id].stages.map((id) => ({
    step,
    stage: closeStages.find((item) => item.id === id)!,
  })),
);

export default function HowItWorksPage() {
  return (
    <Page>
      <BreadcrumbJsonLd items={[{ name: "How it works", url: canonicalUrl("/how-it-works") }]} />
      <section className={s.howHero} aria-labelledby="how-heading">
        <div className={cx("bp-shell", s.howGrid)}>
          <div className={s.howSay}>
            <h1 id="how-heading" className={p.h1}>
              From first message <em>to handover.</em>
            </h1>
            <p className={s.lead}>{copy.intro}</p>
            <Link href={action.href} className={cx("bp-btn bp-btn-pulse", p.big)}>
              {action.label}
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          </div>

          <ol className={s.stairs} aria-label={`The ${pathSteps.length} steps`}>
            {pathSteps.map((step, index) => (
              <li key={step.id} style={{ display: "contents" }}>
                <a
                  href={`#step-${step.id}`}
                  className={cx(s.stair, toneClass[detail[step.id].tone])}
                  style={{ "--i": index } as CSSProperties}
                >
                  <span className={s.stairN} aria-hidden="true">
                    {index + 1}
                  </span>
                  <StageArt id={detail[step.id].art} />
                  <span className={s.stairTitle}>{step.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={p.sec} aria-label="Every stage, in order">
        <div className="bp-shell">
          <Journey
            scenes={order.map(({ step, stage }, index) => (
              <div key={stage.id} className={cx(s.scene, toneClass[detail[step.id].tone])}>
                <p className={s.sceneTop}>
                  <span>
                    Stage {index + 1} of {order.length}
                  </span>
                  <span>{step.title}</span>
                </p>
                <StageArt id={stage.id} className={s.sceneArt} />
                <p className={s.sceneName}>{stage.label}</p>
              </div>
            ))}
          >
            {pathSteps.map((step, stepIndex) => {
              const info = detail[step.id];
              const person = info.who ? getSpecialist(info.who) : null;
              return (
                <section key={step.id} id={`step-${step.id}`} className={s.group}>
                  <header className={s.groupHead}>
                    <p className={s.groupN}>
                      <b aria-hidden="true">{stepIndex + 1}</b>
                      Step {stepIndex + 1} of {pathSteps.length}
                    </p>
                    <h2>{step.title}</h2>
                    <p className={s.holds}>
                      <span>You hold</span>
                      {step.holds}
                    </p>
                    {person ? <PersonChip person={person} ground="light" /> : null}
                    <p className={s.groupLine}>{info.line}</p>
                  </header>

                  {info.stages.map((id) => {
                    const index = order.findIndex((item) => item.stage.id === id);
                    const stage = order[index].stage;
                    const pricedId = priceOf[id];
                    const priced = pricedId ? offerRow(pricedId) : undefined;
                    return (
                      <article key={id} id={`stage-${id}`} className={s.card} data-stage={index}>
                        <header className={s.cardHead}>
                          <span className={s.cardGlyph} aria-hidden="true">
                            <StageArt id={id} />
                          </span>
                          <h3>{stage.label}</h3>
                          {priced ? (
                            <span className={s.cardPrice}>
                              <Money value={priced.price} />
                              <small>{priced.meter}</small>
                            </span>
                          ) : null}
                        </header>
                        <p>{stage.happens}</p>
                        <div className={s.artefact}>
                          <span>You receive</span>
                          <b>{stage.receive}</b>
                        </div>
                        <details className={s.more}>
                          <summary>What you sign and see</summary>
                          <dl>
                            <div>
                              <dt>You sign</dt>
                              <dd>{stage.sign}</dd>
                            </div>
                            <div>
                              <dt>You can see</dt>
                              <dd>{stage.see}</dd>
                            </div>
                          </dl>
                        </details>
                        {"href" in stage || "demoHref" in stage ? (
                          <p className={s.cardLinks}>
                            {"href" in stage ? (
                              <Link href={stage.href} className={s.textLink}>
                                {stage.hrefLabel}
                                <Go />
                              </Link>
                            ) : null}
                            {"demoHref" in stage ? (
                              <Link href={stage.demoHref} className={s.textLink}>
                                <span className={s.stamp}>Sample</span>
                                Open the sample workspace
                              </Link>
                            ) : null}
                          </p>
                        ) : null}
                      </article>
                    );
                  })}
                </section>
              );
            })}
          </Journey>
        </div>
      </section>

      <Block
        id="proof"
        ground="mist"
        title={
          <>
            Provable, <em>not promised.</em>
          </>
        }
        line="A promise is a sentence. A system is a link."
      >
        <ul className={s.proofs}>
          {guarantees.map((row) => (
            <li key={row.href}>
              <Link href={row.href} className={s.proof}>
                <span>
                  <b>{row.claim}</b>
                  <span style={{ display: "block", marginTop: 8 }}>{row.proof}</span>
                </span>
                <span className={s.proofFoot}>
                  {row.href.startsWith("/demo") ? <span className={s.stamp}>Sample workspace</span> : null}
                  <i aria-hidden="true">→</i>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className={s.host}>
          <span className={s.stamp}>Sample</span> {pageFrame.demo}
        </p>
      </Block>

      <Closing
        id="how-close"
        title="Start with a written review."
        href={action.href}
        label={action.label}
      />
      <StickyBar href={action.href} label="Start" note="Free written review" />
    </Page>
  );
}
