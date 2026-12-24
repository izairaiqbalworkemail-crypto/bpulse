"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ladder } from "@/content/ladder";
import { MoreLink, PrimaryAction, Reveal } from "./bits";
import { useSeen } from "./motion";
import shared from "./landing.module.css";
import s from "./Pricing.module.css";

export type OfferView = {
  percent: number;
  endLabel: string;
  /** Offer prices by ladder id, computed on the server from the published ladder. */
  prices: Record<string, { original: string; offer: string } | null>;
} | null;

/** The first four rungs, in plain words. The rest are on /pricing. */
const plain: Record<string, string> = {
  read: "Project review",
  session: "Plan your build",
  check: "Review your code",
  slice: "Ship a first feature",
};
const rungs = ladder.filter((rung) => rung.id in plain);

export function Pricing({ offer }: { offer: OfferView }) {
  const [ref, seen] = useSeen<HTMLOListElement>("0px 0px -20% 0px");
  return (
    <section id="pricing" className={`${shared.section} ${s.band}`} aria-labelledby="l2-price-title">
      <div className={`${shared.shell} ${s.layout}`}>
        <Reveal as="header" className={`${shared.head} ${s.head}`}>
          <h2 id="l2-price-title" className={shared.h2}>
            Published prices. No negotiation.
          </h2>
          <p className={shared.lede}>Every engagement has a fixed price, the same for every client.</p>
          {offer && (
            <p className={s.offer}>
              <b>{offer.percent}% off</b>
              <span>
                Launch offer for engagements agreed in writing by {offer.endLabel}. Scope unchanged.
              </span>
            </p>
          )}
          <div className={s.actions}>
            <PrimaryAction light />
            <MoreLink href="/pricing" className={s.more}>
              See all pricing
            </MoreLink>
          </div>
        </Reveal>
        <ol ref={ref} className={s.stairs} data-stairs data-in={seen ? "1" : undefined}>
          {rungs.map((rung, i) => {
            const price = offer?.prices[rung.id] ?? null;
            return (
              <li key={rung.id} style={{ "--i": i } as CSSProperties} data-free={rung.id === "read" || undefined}>
                <Link href={rung.id === "read" ? "#start" : rung.href} className={s.step}>
                  <span className={s.what}>{plain[rung.id]}</span>
                  <span className={s.meter}>{rung.meter}</span>
                  <span className={s.price}>
                    {price ? (
                      <>
                        <s>
                          <span className="bp-sr">Published price </span>
                          {price.original}
                        </s>
                        <strong data-settle>
                          <span className="bp-sr">Launch offer price </span>
                          {price.offer}
                        </strong>
                      </>
                    ) : (
                      <strong>{rung.price}</strong>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
