import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Fold } from "@/components/pulse/pricing2/client";
import { CompareTable } from "@/components/pulse/pricing2/pricing";
import { pricingExcluded, pricingIncluded, pricingPay, pricingQuestions } from "@/content/pricing";
import { Scene, type SceneId } from "./art";
import { ChairTiers, Finder, Journey, PaySteps, Reveal } from "./client";
import { book, buildSteps, buildTiers, offerNote } from "./data";
import { Arrow, BookLink, cx } from "./parts";
import s from "./p3.module.css";

/**
 * The pricing remake, section by section. Every price, duration and line
 * about an engagement is read from the content modules through `data.ts`.
 */

export const HERO_ACTION = "p3-book";
export const CLOSE_ACTION = "p3-close-book";

/* 1. First screen: the price finder */
export function Hero() {
  const steps = buildSteps();
  const offer = offerNote();
  return (
    <section className={s.hero} aria-labelledby="p3-title">
      <div className={cx(s.wrap, s.heroGrid)}>
        <div className={s.say}>
          {offer ? (
            <p className={s.offer}>
              <span className={s.offerDot} aria-hidden="true" />
              {offer.line}
            </p>
          ) : null}
          <h1 id="p3-title" className={s.h1}>
            Find your price <em>in one tap.</em>
          </h1>
          <p className={s.lede}>
            Every price is published and the same for everyone. Pick where you are.
          </p>
          <div className={s.actions}>
            <BookLink {...book} id={HERO_ACTION} className={cx("bp-btn-pulse", s.big)} />
            <a href="#p3-path" className={s.quiet}>
              See all six steps
              <span aria-hidden="true"> ↓</span>
            </a>
          </div>
          <Link className={s.quiet} href="/vibe-code-cleanup#packages">
            See Vibe Code Cleanup pricing →
          </Link>
        </div>
        <Finder steps={steps} percent={offer?.percent ?? null} />
      </div>
    </section>
  );
}

/* 2. The ladder as one path, with the full table behind a disclosure */
export function PathSection() {
  return (
    <section className={cx(s.band, s.bandTint)} aria-labelledby="p3-path">
      <div className={s.pathHead}>
        <h2 id="p3-path" className={s.h2}>
          Six steps. <em>Free to ongoing.</em>
        </h2>
        <Journey steps={buildSteps()} />
      </div>
      <div className={s.wrap}>
        <Fold
          className={s.compare}
          summaryClassName={s.compareSum}
          bodyClassName={s.compareBody}
          summary={
            <>
              Compare everything
              <span className={s.mark} aria-hidden="true" />
            </>
          }
        >
          <CompareTable />
        </Fold>
      </div>
    </section>
  );
}

/* 3. What every price includes */
const shown: readonly { match: RegExp; scene: SceneId; tone: string }[] = [
  { match: /^Fixed scope/, scene: "scope", tone: "mist" },
  { match: /^A named engineer/, scene: "person", tone: "mint" },
  { match: /^Live progress/, scene: "progress", tone: "coral" },
  { match: /^IP assigned/, scene: "rights", tone: "blue" },
];

export function IncludedSection() {
  const lead = shown.flatMap((entry) => {
    const text = pricingIncluded.items.find((item) => entry.match.test(item));
    return text ? [{ ...entry, text }] : [];
  });
  const rest = pricingIncluded.items.filter((item) => !lead.some((entry) => entry.text === item));

  return (
    <section className={s.sec} aria-labelledby="p3-in">
      <div className={s.wrap}>
        <h2 id="p3-in" className={s.h2}>
          Inside every price. <em>{pricingIncluded.note}</em>
        </h2>
        <Reveal>
          <ul className={s.incl}>
            {lead.map((entry, index) => (
              <li key={entry.text} data-tone={entry.tone} style={{ "--i": index } as CSSProperties}>
                <span className={s.inclArt}>
                  <Scene id={entry.scene} />
                </span>
                <span className={s.inclText}>{entry.text}</span>
              </li>
            ))}
          </ul>
        </Reveal>
        <Fold
          className={s.more}
          summaryClassName={s.moreSum}
          bodyClassName={s.moreBody}
          summary={
            <>
              Also included, and what we do not do
              <span className={s.mark} aria-hidden="true" />
            </>
          }
        >
          <div>
            <h3>Also included</h3>
            <ul>
              {rest.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>What we do not do</h3>
            <ul>
              {pricingExcluded.map((item) => (
                <li key={item.title}>
                  <b>{item.title}.</b> {item.body}
                </li>
              ))}
            </ul>
          </div>
        </Fold>
      </div>
    </section>
  );
}

/* 4. How paying works */
export function PaySection() {
  return (
    <section className={cx(s.band, s.bandMist)} aria-labelledby="p3-pay">
      <div className={s.wrap}>
        <h2 id="p3-pay" className={s.h2}>
          Reserve first. <em>Pay once we confirm.</em>
        </h2>
        <PaySteps steps={pricingPay.steps} />
        <p className={s.payNote}>{pricingPay.note}</p>
      </div>
    </section>
  );
}

/* 5. After launch */
export function ChairSection() {
  return (
    <section className={s.sec} aria-labelledby="p3-chair">
      <div className={cx(s.wrap, s.chairGrid)}>
        <div className={s.chairLead}>
          <h2 id="p3-chair" className={s.h2}>
            After launch, <em>until you do not need us.</em>
          </h2>
          <p className={s.lede}>Handover is included in every project. Cancel any month.</p>
          <Link href="/second-chair" className={s.quiet}>
            See Second Chair
            <Arrow />
          </Link>
        </div>
        <ChairTiers tiers={buildTiers()} />
      </div>
    </section>
  );
}

/* 6. Questions, and the one action */
const questions = [0, 1, 2, 4].flatMap((index) => {
  const item = pricingQuestions[index];
  return item ? [item] : [];
});

export function CloseSection({ end }: Readonly<{ end: ReactNode }>) {
  return (
    <section className={cx(s.sec, s.last)} aria-labelledby="p3-q">
      <div className={cx(s.wrap, s.closeGrid)}>
        <div>
          <h2 id="p3-q" className={s.h2}>
            Questions about the money
          </h2>
          <div className={s.qs}>
            {questions.map((item) => (
              <Fold
                key={item.q}
                name="p3-q"
                className={s.q}
                summaryClassName={s.qSum}
                bodyClassName={s.qBody}
                summary={
                  <>
                    <span>{item.q}</span>
                    <span className={s.mark} aria-hidden="true" />
                  </>
                }
              >
                <p>{item.a}</p>
              </Fold>
            ))}
          </div>
        </div>
        <aside className={s.close} aria-labelledby="p3-close">
          <span className={cx(s.disc, s.closeA)} aria-hidden="true" />
          <span className={cx(s.disc, s.closeB)} aria-hidden="true" />
          <h2 id="p3-close" className={s.closeTitle}>
            Still deciding? Talk it through.
          </h2>
          <div className={s.closeActions}>
            <BookLink {...book} id={CLOSE_ACTION} className={cx(s.big, s.onBlue)} />
            <Link href="/read" className={s.closeQuiet}>
              Or start free with The Read
              <Arrow />
            </Link>
          </div>
        </aside>
      </div>
      {end}
    </section>
  );
}
