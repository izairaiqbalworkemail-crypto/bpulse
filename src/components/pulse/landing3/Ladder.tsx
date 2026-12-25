import type { CSSProperties } from "react";
import Link from "next/link";
import { ladder } from "@/content/ladder";
import { MoreLink, PrimaryAction, Reveal } from "../landing2/bits";
import { plainRung, reviewLine, type OfferView } from "./copy";
import v from "./v3.module.css";
import s from "./Ladder.module.css";

/** Every published rung, smallest first, each one a wider step than the last. */
export function Ladder({ offer }: { offer: OfferView }) {
  return (
    <section id="pricing" className={`${v.sec} ${s.band}`} aria-labelledby="v3-price-title">
      <div className={v.shell}>
        <Reveal as="header" className={`${v.head} ${v.split} ${s.head}`}>
          <h2 id="v3-price-title" className={v.h2}>
            Fixed prices for code audits, MVP builds and full products.
          </h2>
          <div>
            {offer && (
              <p className={s.offer}>
                <b>{offer.percent}% off</b>
                <span>
                  Launch offer for engagements agreed in writing by {offer.endLabel}. Scope unchanged.
                </span>
              </p>
            )}
            <p className={s.lede}>Every engagement has a fixed price, the same for every client.</p>
          </div>
        </Reveal>

        <ol className={s.stairs}>
          {ladder.map((rung, index) => {
            const price = offer?.prices[rung.id] ?? null;
            return (
              <Reveal as="li" kind="left" delay={index * 70} key={rung.id} className={s.rung}>
                <Link
                  href={rung.id === "read" ? "#start" : rung.href}
                  className={s.step}
                  data-free={rung.id === "read" || undefined}
                  style={{ "--i": index } as CSSProperties}
                >
                  <span className={s.what}>
                    <strong>{plainRung[rung.id]}</strong>
                    <span>{rung.meter}</span>
                  </span>
                  <span className={s.body}>{rung.body}</span>
                  <span className={s.price}>
                    {price ? (
                      <>
                        <s>
                          <span className="bp-sr">Published price </span>
                          {price.original}
                        </s>
                        <strong>
                          <span className="bp-sr">Launch offer price </span>
                          {price.offer}
                        </strong>
                      </>
                    ) : (
                      <strong>{rung.price}</strong>
                    )}
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </ol>

        <div className={s.foot}>
          <div className={s.action}>
            <PrimaryAction light />
            <p>{reviewLine}</p>
          </div>
          <MoreLink href="/pricing" className={s.more}>
            See all pricing
          </MoreLink>
        </div>
      </div>
    </section>
  );
}
