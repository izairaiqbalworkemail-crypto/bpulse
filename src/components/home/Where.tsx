"use client";

import Link from "next/link";
import { Item, Stagger } from "@/components/landing/Reveal";
import { pulseCopy, whereCopy } from "@/content/home";
import { ladder } from "@/content/ladder";

function offerFor(href: string) {
  return ladder.find((row) => row.href === href);
}

/**
 * Destination desk. The Read is the object. The other five stay a map.
 */
export function Where() {
  const [recommended, ...rest] = whereCopy.rows;
  const start = offerFor(recommended.href);

  return (
    <section id="where" aria-labelledby="where-heading" className="letter-where">
      <div className="letter-where-desk">
        <div className="letter-where-lead">
          <p className="kicker">
            {whereCopy.n} · {whereCopy.kicker}
          </p>
          <h2 id="where-heading" className="letter-where-title">
            {whereCopy.heading}
          </h2>
          <p className="letter-where-dek">{whereCopy.dek}</p>

          <article className="letter-where-start" aria-label={recommended.start}>
            <p className="letter-where-start-mark">{whereCopy.recommended}</p>
            <p className="letter-where-start-if">{recommended.if}</p>
            <p className="letter-where-start-name">{recommended.start}</p>
            {start ? (
              <>
                <p className="letter-where-start-meta">
                  {start.price}
                  <span aria-hidden="true"> · </span>
                  {start.meter}
                </p>
                <p className="letter-where-start-credit">{start.credit}</p>
              </>
            ) : null}
            <Link
              href={recommended.href}
              className="btn btn-ink letter-ask min-h-12 px-8 text-[15px]"
            >
              {pulseCopy.primary}
            </Link>
          </article>
        </div>

        <nav aria-label={whereCopy.kicker}>
        <Stagger className="letter-doors" gap={0.05}>
          {rest.map((row, index) => {
            const offer = offerFor(row.href);
            return (
              <Item key={row.href}>
                <Link href={row.href}>
                  <span className="letter-doors-index">
                    {String(index + 2).padStart(2, "0")}
                  </span>
                  <span className="letter-doors-body">
                    <span className="letter-doors-if">{row.if}</span>
                    <span className="letter-doors-end">
                      <span className="letter-doors-start">{row.start}</span>
                      {offer ? (
                        <span className="letter-doors-meta">
                          {offer.price}
                          <span aria-hidden="true"> · </span>
                          {offer.meter}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </Link>
              </Item>
            );
          })}
        </Stagger>
        </nav>
      </div>
    </section>
  );
}
