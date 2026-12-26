import type { CSSProperties } from "react";
import Link from "next/link";
import { Trail } from "@/components/Trail";
import { offerRow, offerRows, type OfferId } from "@/components/pulse/engage/offers";
import { ladderPrices, money } from "@/content/ladder";
import { activeOffer, offerEndLabel } from "@/content/launch-offer";
import { pricingExcluded, pricingIncluded, pricingPay } from "@/content/pricing";
import { secondChairTiers } from "@/content/second-chair";
import { Glyph, Icon, type IconId } from "./art";
import { Fold, Reveal, Switcher } from "./client";
import { Arrow, Money, cx, toneClass, type Tone } from "./parts";
import styles from "./p2.module.css";

/**
 * The sections of the pricing page. Every price, duration and
 * sentence about an engagement is read from the content modules.
 */

const at = (index: number) => ({ "--i": index }) as CSSProperties;

/* 1. First screen */
export function PricingHero() {
  const offer = activeOffer();
  const read = offerRow("read");
  return (
    <section className={styles.hero} aria-labelledby="p2-title">
      <div className={cx("bp-shell", styles.heroGrid)}>
        <div className={styles.heroSay}>
          <Trail items={[{ name: "Pricing" }]} path="/pricing" />
          <h1 id="p2-title" className={styles.h1}>
            Every price, published. <em>Start free.</em>
          </h1>
          <p className={styles.heroLine}>
            Free to {money(ladderPrices.closeMax)}, the same prices for everyone, with no form to
            see them.
          </p>
          <Link href={read.href} className={cx("bp-btn bp-btn-pulse", styles.big)}>
            Start free
            <span className="bp-btn-arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>

        {offer ? (
          <div className={cx(styles.offerBlock, toneClass.blue)}>
            <span className={cx(styles.orb, styles.orbA)} aria-hidden="true" />
            <span className={cx(styles.orb, styles.orbB)} aria-hidden="true" />
            <span className={cx(styles.orb, styles.orbC)} aria-hidden="true" />
            <span className={styles.offerTag}>Launch offer</span>
            <p>
              <span className={styles.offerPct}>
                <span>
                  {offer.percent}
                  <small>%</small>
                </span>
              </span>
              <span className="bp-sr"> off every paid engagement.</span>
            </p>
            <p className={styles.offerSay}>
              <b aria-hidden="true">off every paid engagement</b>
              <span>Agreed before {offerEndLabel(offer)}. The same for every client.</span>
            </p>
          </div>
        ) : (
          <div className={cx(styles.offerBlock, toneClass.blue)}>
            <span className={cx(styles.orb, styles.orbA)} aria-hidden="true" />
            <span className={cx(styles.orb, styles.orbC)} aria-hidden="true" />
            <span className={styles.offerTag}>{read.name}</span>
            <p className={styles.offerPct}>
              <span>{read.price}</span>
            </p>
            <p className={styles.offerSay}>
              <b>{read.meter}</b>
              <span>{read.credit}</span>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/* 2. Where are you starting? */
const starts: readonly { id: OfferId; tone: Tone }[] = [
  { id: "session", tone: "mist" },
  { id: "check", tone: "ink" },
  { id: "slice", tone: "blue" },
  { id: "standing", tone: "mint" },
];

export function StartPicker() {
  const read = offerRow("read");
  return (
    <section className={styles.sec} aria-labelledby="p2-start">
      <Reveal className="bp-shell">
        <div className={styles.rise}>
          <Switcher
            label="Where are you starting?"
            variant="pick"
            lead={
              <h2 id="p2-start" className={styles.h2}>
                Where are you starting?
              </h2>
            }
            foot={
              <p className={styles.pickFoot}>
                {read.need} <Link href={read.href}>{read.name} is free.</Link>
              </p>
            }
            tabs={starts.map(({ id }) => {
              const row = offerRow(id);
              return (
                <span key={id} style={{ display: "contents" }}>
                  <span className={styles.tabDot} aria-hidden="true" />
                  <span>{row.need}</span>
                </span>
              );
            })}
            panels={starts.map(({ id, tone }) => {
              const row = offerRow(id);
              return (
                <article key={id} className={cx(styles.offer, toneClass[tone])}>
                  <div className={styles.offerTop}>
                    <div>
                      <p className={styles.offerNeed}>{row.need}? Start with</p>
                      <h3 className={styles.offerName}>{row.name}</h3>
                    </div>
                    <Glyph id={id} className={styles.offerArt} />
                  </div>
                  <div className={styles.offerPrice}>
                    <Money value={row.price} />
                    <span className={styles.chip}>{row.meter}</span>
                  </div>
                  <div className={styles.offerEnd}>
                    <p className={styles.offerGet}>
                      {row.receive}
                      {id === "standing" ? null : <span>{row.credit}</span>}
                    </p>
                    <Link href={row.href} className={styles.go}>
                      See {row.name}
                      <Arrow />
                    </Link>
                  </div>
                </article>
              );
            })}
          />
        </div>
      </Reveal>
    </section>
  );
}

/* 3. The ladder, as one stepped path */
const stepTone: Record<OfferId, Tone> = {
  read: "mint",
  session: "white",
  check: "white",
  slice: "white",
  close: "blue",
  standing: "ink",
};

const paidTiers = secondChairTiers.filter((tier) => /\$\d/.test(tier.price));

export function LadderPath() {
  return (
    <section className={cx(styles.band, styles.bandMist)} aria-labelledby="p2-ladder">
      <Reveal className="bp-shell">
        <div className={cx(styles.head, styles.rise)}>
          <h2 id="p2-ladder" className={styles.h2}>
            Six steps. Free to ongoing.
          </h2>
          <p className={styles.sub}>Open any step for what you receive.</p>
        </div>

        <div className={styles.steps}>
          {offerRows.map((row, index) => (
            <Fold
              key={row.id}
              name="p2-ladder"
              className={cx(styles.step, styles.rise, toneClass[stepTone[row.id]])}
              style={at(index)}
              summaryClassName={styles.stepSum}
              bodyClassName={styles.stepBody}
              summary={
                <>
                  <Glyph id={row.id} className={styles.stepArt} />
                  <span>
                    <span className={styles.stepName}>{row.name}</span>
                    <span className={styles.stepLine}>{row.need}</span>
                  </span>
                  <span className={styles.stepCost}>
                    <Money value={row.price} />
                    <span className={styles.stepMeter}>{row.meter}</span>
                  </span>
                  <span className={styles.mark} aria-hidden="true" />
                </>
              }
            >
              <p>{row.body}</p>
              {row.id === "standing" ? (
                <ul className={styles.tiers}>
                  {paidTiers.map((tier) => (
                    <li key={tier.id}>
                      <b>{tier.name}</b>
                      <Money value={tier.price} />
                    </li>
                  ))}
                </ul>
              ) : (
                <dl className={styles.facts}>
                  <div>
                    <dt>You receive</dt>
                    <dd>{row.receive}</dd>
                  </div>
                  <div>
                    <dt>Good to know</dt>
                    <dd>{row.credit}</dd>
                  </div>
                </dl>
              )}
              <Link href={row.href} className={styles.go}>
                See {row.name}
                <Arrow />
              </Link>
            </Fold>
          ))}
        </div>

        <p className={cx(styles.same, styles.rise)}>
          The same price for everyone. Any offer is published and applies to all.
        </p>

        <Fold
          className={styles.compare}
          summaryClassName={styles.compareSum}
          summary={
            <>
              <span>Compare everything</span>
              <span className={styles.mark} aria-hidden="true" />
            </>
          }
        >
          <CompareTable />
        </Fold>
      </Reveal>
    </section>
  );
}

/** Every offer side by side. Server-rendered; scrolls sideways when narrow. */
export function CompareTable() {
  return (
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Compare every offer">
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Offer</th>
            <th scope="col">When it fits</th>
            <th scope="col">You receive</th>
            <th scope="col">Duration</th>
            <th scope="col">Credit and terms</th>
            <th scope="col">Price</th>
          </tr>
        </thead>
        <tbody>
          {offerRows.map((row) => (
            <tr key={row.id}>
              <th scope="row">
                <Link href={row.href}>{row.name}</Link>
              </th>
              <td>{row.need}</td>
              <td>{row.receive}</td>
              <td>{row.meter}</td>
              <td>{row.credit}</td>
              <td>
                <Money value={row.price} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* 4. What every price includes */
const shown: readonly { match: RegExp; icon: IconId; tone: string }[] = [
  { match: /^Fixed scope/, icon: "scope", tone: styles.toneMist },
  { match: /^A named engineer/, icon: "person", tone: styles.toneMint },
  { match: /^Live progress/, icon: "progress", tone: styles.toneCoral },
  { match: /^IP assigned/, icon: "rights", tone: styles.toneBlue },
];

export function Included() {
  const lead = shown.flatMap((entry) => {
    const text = pricingIncluded.items.find((item) => entry.match.test(item));
    return text ? [{ ...entry, text }] : [];
  });
  const rest = pricingIncluded.items.filter((item) => !lead.some((entry) => entry.text === item));

  return (
    <>
      <Reveal>
        <ul className={styles.incl}>
          {lead.map((entry, index) => (
            <li key={entry.text} className={styles.rise} style={at(index)}>
              <span className={cx(styles.inclIcon, entry.tone)}>
                <Icon id={entry.icon} />
              </span>
              {entry.text}
            </li>
          ))}
        </ul>
      </Reveal>
      <Fold
        className={styles.more}
        summaryClassName={styles.moreSum}
        bodyClassName={styles.moreBody}
        summary={
          <>
            <span>Also included, and what we do not do</span>
            <span className={styles.mark} aria-hidden="true" />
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
    </>
  );
}

/* 5. How paying works */
export function PaySequence() {
  return (
    <section className={styles.sec} aria-labelledby="p2-pay">
      <div className="bp-shell">
        <Reveal className={styles.pay}>
          <h2 id="p2-pay" className={styles.h2}>
            Reserve first. <em>Pay once we confirm.</em>
          </h2>
          <ol className={styles.track}>
            {pricingPay.steps.map((step, index) => (
              <li key={step} style={at(index)}>
                <span className={styles.node} aria-hidden="true">
                  {index + 1}
                  <span className={styles.nodeOn}>{index + 1}</span>
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className={styles.payNote}>{pricingPay.note}</p>
        </Reveal>
      </div>
    </section>
  );
}
