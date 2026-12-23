"use client";

import { useState } from "react";
import Link from "next/link";
import { ReadFigure } from "@/components/pulse/engage/figures";
import { Price } from "@/components/pulse/engage/parts";
import { offerRow, offerRows, pathSteps, type OfferId } from "@/components/pulse/engage/offers";
import { afterCopy } from "@/content/home";
import { pricingStart } from "@/content/pricing";
import { secondChairTiers } from "@/content/second-chair";
import {capabilitiesForOffer} from "@/content/capabilities";
import { track } from "@/lib/analytics/public";

/** The tiers that are bought after launch; Handover is part of every project. */
const tiers = secondChairTiers.filter((tier) => tier.id !== "handover");

function clicked(id: OfferId) {
  track("pricing.rung.clicked", { rung: id });
}

/**
 * Every published offer, three ways: a starting-point selector, the offers
 * laid out along the engagement, and one table that compares them all.
 * Choosing a starting point marks the same offer in both.
 */
export function PricingExplorer({ children }: Readonly<{ children: React.ReactNode }>) {
  const [picked, setPicked] = useState<OfferId | null>(null);
  const chosen = picked ? offerRow(picked) : null;

  return (
    <>
      <section className="bpe-pr-top" aria-labelledby="pricing-heading">
        <div className="bp-shell bpe-pr-top-grid">
          {children}

          <div className="bpe-needs" role="group" aria-labelledby="needs-label">
            <p id="needs-label" className="bpe-needs-q">
              Where are you starting from?
            </p>
            <div className="bpe-needs-list">
              {offerRows.map((row) => {
                const on = picked === row.id;
                return (
                  <button
                    key={row.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPicked(on ? null : row.id)}
                    className={on ? "bpe-needchip is-on" : "bpe-needchip"}
                  >
                    {row.need}
                  </button>
                );
              })}
            </div>
            <p className="bpe-needs-out" aria-live="polite">
              {chosen ? (
                <>
                  <span>Start with</span>
                  <Link href={chosen.href} onClick={() => clicked(chosen.id)}>
                    {chosen.name}
                  </Link>
                  <span>
                    {chosen.price} · {chosen.meter}
                  </span>
                </>
              ) : (
                <span>Pick one and the offer that fits is marked below.</span>
              )}
            </p>
          </div>
        </div>
        {chosen && <div className="bp-shell bpe-choice">
          <h2>{chosen.name}</h2>
          <p>{chosen.body}</p>
          <div className="bp-chips">{capabilitiesForOffer(chosen.id).map(c=><Link className="bp-chip" href={c.href} key={c.id}>{c.need} ↗</Link>)}</div>
          <Link className="bp-link" href={chosen.href}>Explore {chosen.name}</Link>
        </div>}
      </section>

      <section className="bpe-pr-offers" aria-label="The published offers">
        <div className="bp-shell">
          <ol className="bpe-path">
            {pathSteps.map((step) => (
              <li key={step.id} className="bpe-path-col">
                <p className="bpe-path-step">
                  <span>{step.title}</span>
                </p>
                <div className="bpe-path-cards">
                  {step.offers.map((id) => {
                    const row = offerRow(id);
                    const on = picked === id;
                    return (
                      <article
                        key={id}
                        className={on ? `bpe-offer bpe-offer-${id} is-on` : `bpe-offer bpe-offer-${id}`}
                      >
                        <header className="bpe-offer-head">
                          <h2 className="bpe-offer-name">
                            <Link href={row.href} onClick={() => clicked(id)}>
                              {row.name}
                            </Link>
                          </h2>
                          {on ? (
                            <span className="bp-chip bp-chip-mist">Start here</span>
                          ) : (
                            <span className="bp-chip">{row.meter}</span>
                          )}
                        </header>
                        <p className="bpe-offer-price">
                          <Price value={row.price} />
                        </p>
                        <p className="bpe-offer-body">{row.body}</p>
                        {id === "standing" ? (
                          <ul className="bpe-offer-tiers">
                            {tiers.map((tier) => (
                              <li key={tier.id}>
                                <b>{tier.name}</b>
                                <span>{tier.price}</span>
                                <small>{tier.meter}</small>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <>
                            {id === "read" ? (
                              <span className="bpe-offer-fig">
                                <ReadFigure />
                              </span>
                            ) : null}
                            <p className="bpe-offer-credit">{row.credit}</p>
                          </>
                        )}
                        {id === "read" || id === "standing" ? (
                          <span className="bpe-offer-cta" aria-hidden="true">
                            {id === "read" ? pricingStart.label : afterCopy.open}
                            <span>→</span>
                          </span>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bpe-sec bpe-pr-compare" aria-labelledby="compare-heading">
        <div className="bp-shell">
          <header className="bpe-head">
            <h2 id="compare-heading" className="bpe-h2">
              Compare the offers
            </h2>
            <p className="bp-lede">
              When each one fits, what you receive, how long it takes and what it costs.
            </p>
          </header>

          <div className="bpe-tablewrap" tabIndex={0} role="region" aria-labelledby="compare-heading">
            <table className="bpe-table bpe-compare">
              <thead>
                <tr>
                  <th scope="col">Offer</th>
                  <th scope="col">When it fits</th>
                  <th scope="col">You receive</th>
                  <th scope="col">Duration</th>
                  <th scope="col">Credit and terms</th>
                  <th scope="col" className="is-num">
                    Published price
                  </th>
                </tr>
              </thead>
              <tbody>
                {offerRows.map((row) => (
                  <tr key={row.id} className={picked === row.id ? "is-on" : undefined}>
                    <th scope="row">
                      <Link href={row.href} onClick={() => clicked(row.id)}>
                        {row.name}
                      </Link>
                    </th>
                    <td>{row.need}</td>
                    <td>{row.receive}</td>
                    <td className="is-nowrap">{row.meter}</td>
                    <td>{row.credit}</td>
                    <td className="is-num">{row.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="bpe-table-hint">Swipe the table sideways to see every column.</p>
        </div>
      </section>
    </>
  );
}
