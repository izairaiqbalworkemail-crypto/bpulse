import type { ReactNode } from "react";
import Link from "next/link";
import { activeOffer, offerEndLabel, offerText } from "@/content/launch-offer";
import { Fold, Reveal, Switcher } from "./client";
import { Money, cx, toneClass, type Tone } from "./parts";
import styles from "./p2.module.css";

/**
 * The engagement page template. The Check is the first page built from it;
 * every part takes its content as props so the Read, the Session, the First
 * Slice, the Close and Second Chair can use the same parts.
 */

/* First screen: what it is, the price, the duration and one action. */
export function EngageHero({
  name,
  title,
  line,
  price,
  meter,
  credit,
  action,
  tone = "ink",
  backHref,
  children,
}: Readonly<{
  name: string;
  title: ReactNode;
  line: string;
  /** The published price string, straight from the ladder. */
  price: string;
  meter: string;
  credit?: string;
  action: { href: string; label: string };
  tone?: Tone;
  backHref: string;
  /** An optional figure at the foot of the price block. */
  children?: ReactNode;
}>) {
  const offer = offerText(price) ? activeOffer() : null;
  return (
    <section className={styles.hero} aria-labelledby="p2-title">
      <div className={cx("bp-shell", styles.heroGrid)}>
        <div className={styles.heroSay}>
          <p className={styles.crumb}>
            <Link href={backHref}>Pricing</Link>
            <span aria-hidden="true">/</span>
            <span>{name}</span>
          </p>
          <h1 id="p2-title" className={styles.h1}>
            {title}
          </h1>
          <p className={styles.heroLine}>{line}</p>
          <Link href={action.href} className={cx("bp-btn bp-btn-pulse", styles.big)}>
            {action.label}
            <span className="bp-btn-arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>

        <aside className={cx(styles.ticket, toneClass[tone])} aria-label={`${name}: price and duration`}>
          <span className={cx(styles.orb, styles.ticketOrb)} aria-hidden="true" />
          <div className={styles.ticketTop}>
            <span className={styles.ticketLabel}>
              {offer ? `${offer.percent}% launch offer` : "Published price"}
            </span>
            <span className={styles.chip}>{meter}</span>
          </div>
          <p className={styles.ticketPrice}>
            <Money value={price} />
          </p>
          <div className={styles.ticketEnd}>
            {children}
            {credit ? <p className={styles.ticketCredit}>{credit}</p> : null}
            {offer ? (
              <p className={styles.ticketOffer}>
                Offer price for engagements agreed before {offerEndLabel(offer)}.
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </section>
  );
}

/* The deliverable, shown as the object you receive. Always labelled a sample. */
export type SampleDoc = {
  kind: string;
  prepared: string | null;
  verdictLabel: string;
  verdict: string;
  source: string;
  sections: readonly { title: string; body: string }[];
  findings: readonly { n: string; line: string }[];
  limits: readonly string[];
  sourceNote: string;
};

export function Deliverable({
  id,
  title,
  line,
  doc,
}: Readonly<{ id: string; title: ReactNode; line: string; doc: SampleDoc }>) {
  const [first, ...rest] = doc.sections;
  return (
    <section className={cx(styles.band, styles.bandMist)} aria-labelledby={id}>
      <Reveal className={cx("bp-shell", styles.split)}>
        <div className={cx(styles.splitLead, styles.rise)}>
          <h2 id={id} className={styles.h2}>
            {title}
          </h2>
          <p className={styles.sub}>{line}</p>
          <Fold
            className={styles.limits}
            summaryClassName={styles.moreSum}
            summary={
              <>
                <span>About this sample</span>
                <span className={styles.mark} aria-hidden="true" />
              </>
            }
          >
            <ul>
              <li>{doc.sourceNote}</li>
              {doc.limits.map((limit) => (
                <li key={limit}>{limit}</li>
              ))}
            </ul>
          </Fold>
        </div>

        <div className={styles.desk}>
          <span className={styles.sheetBack} aria-hidden="true" />
          <article className={styles.sheet} aria-label={`Sample ${doc.kind.toLowerCase()}`}>
            <header className={styles.sheetHead}>
              <span>
                {doc.kind}
                {doc.prepared ? ` · ${doc.prepared}` : ""}
              </span>
              <span className={styles.stamp}>Sample</span>
            </header>
            <div>
              <h3 className={styles.sheetVerdict}>
                {doc.verdictLabel}: <em>{doc.verdict}</em>
              </h3>
              <p>{doc.source}</p>
            </div>
            {first ? (
              <section>
                <h4>{first.title}</h4>
                <p>{first.body}</p>
              </section>
            ) : null}
            {doc.findings.length > 0 ? (
              <section>
                <h4>Findings</h4>
                <ol className={styles.findings}>
                  {doc.findings.map((finding) => (
                    <li key={finding.n}>
                      <span>{finding.n}</span>
                      {finding.line}
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
            {rest.map((section) => (
              <section key={section.title}>
                <h4>{section.title}</h4>
                <p>{section.body}</p>
              </section>
            ))}
          </article>
        </div>
      </Reveal>
    </section>
  );
}

/* From booking to the result: the steps before, then the days as rising bars. */
export function StepsDiagram({
  id,
  title,
  line,
  before,
  days,
  finish,
}: Readonly<{
  id: string;
  title: ReactNode;
  line: string;
  before: readonly string[];
  days: readonly { day: string; title: string; body: string }[];
  /** A short word marking what the last day ends with. */
  finish?: string;
}>) {
  return (
    <section className={styles.sec} aria-labelledby={id}>
      <Reveal className="bp-shell">
        <div className={cx(styles.head, styles.rise)}>
          <h2 id={id} className={styles.h2}>
            {title}
          </h2>
          <p className={styles.sub}>{line}</p>
        </div>
        <ol className={cx(styles.before, styles.rise)}>
          {before.map((step) => (
            <li key={step}>
              <i aria-hidden="true" />
              {step}
            </li>
          ))}
        </ol>
        <Switcher
          label="The days"
          variant="days"
          tabs={days.map((day, index) => (
            <span key={day.day} style={{ display: "contents" }}>
              <span>{day.day}</span>
              <span className={styles.dayTitle}>{day.title}</span>
              {finish && index === days.length - 1 ? (
                <span className={styles.dayFlag}>{finish}</span>
              ) : null}
            </span>
          ))}
          panels={days.map((day) => (
            <div key={day.day} className={styles.dayPanel}>
              <h3>
                <span>{day.day}.</span> {day.title}
              </h3>
              <p>{day.body}</p>
            </div>
          ))}
        />
      </Reveal>
    </section>
  );
}

/* What happens next, for each possible result. */
export type Outcome = {
  id: string;
  label: string;
  title: string;
  body: string;
  tone: Tone;
  next?: {
    label: string;
    name: string;
    price: string;
    meter: string;
    href: string;
  };
  note?: string;
};

export function Outcomes({
  id,
  title,
  line,
  items,
  start = 0,
}: Readonly<{ id: string; title: ReactNode; line: string; items: readonly Outcome[]; start?: number }>) {
  return (
    <section className={styles.sec} aria-labelledby={id}>
      <Reveal className="bp-shell">
        <div className={cx(styles.head, styles.rise)}>
          <h2 id={id} className={styles.h2}>
            {title}
          </h2>
          <p className={styles.sub}>{line}</p>
        </div>
        <div className={styles.rise}>
          <Switcher
            label="The verdict"
            variant="verdict"
            start={start}
            tabs={items.map((item) => (
              <span key={item.id}>{item.label}</span>
            ))}
            panels={items.map((item) => (
              <article key={item.id} className={cx(styles.outcome, toneClass[item.tone])}>
                <div className={styles.outcomeSay}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
                {item.next ? (
                  <div className={styles.next}>
                    <span className={styles.nextLabel}>{item.next.label}</span>
                    <span className={styles.nextName}>{item.next.name}</span>
                    <Money value={item.next.price} />
                    <span className={styles.chip}>{item.next.meter}</span>
                    <Link href={item.next.href} className={styles.go}>
                      See {item.next.name}
                      <i aria-hidden="true">→</i>
                    </Link>
                  </div>
                ) : item.note ? (
                  <div className={styles.next}>
                    <span className={styles.nextLabel}>Next</span>
                    <span className={styles.nextName}>{item.note}</span>
                  </div>
                ) : null}
              </article>
            ))}
          />
        </div>
      </Reveal>
    </section>
  );
}

/** The possible results as three marks; the highlight passes across them. */
export function Trio({ labels }: Readonly<{ labels: readonly string[] }>) {
  return (
    <ul className={styles.trio} aria-label="The possible verdicts">
      {labels.map((label, index) => (
        <li key={label} style={{ animationDelay: `${index * 1.6}s` }}>
          {label}
        </li>
      ))}
    </ul>
  );
}
