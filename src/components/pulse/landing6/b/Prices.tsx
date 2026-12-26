"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { Arrow } from "./bits";
import type { PricesData } from "./data";
import { useSeen } from "./useSeen";
import s from "./Prices.module.css";

const glyphs: Record<string, string> = {
  number: "M4 2.5h6l2.5 2.500v8.500h-8.500zM6.500 7h3.500M6.500 9.500h3.500",
  change: "M2.500 5.500h10l-2.500-2.500M13.500 10.500h-10l2.500 2.500",
  credit: "M13 8a5 5 0 1 1-1.600-3.700M13 2.500v2.500h-2.500",
  same: "M3.500 6h9M3.500 10h9",
};

/**
 * Episode 8. The published ladder as one path of six tickets. "Where are you
 * now?" moves the start marker to the engagement the pricing page routes that
 * situation to. Prices arrive already computed, offer included.
 */
export function Prices({ data }: { data: PricesData }) {
  const [at, setAt] = useState(data.routes[0].id);
  const ref = useRef<HTMLDivElement>(null);
  const phase = useSeen(ref);
  const index = Math.max(0, data.tickets.findIndex((ticket) => ticket.id === at));

  return (
    <div ref={ref} className={s.prices} data-phase={phase}>
      <div className={s.top}>
        <fieldset className={s.where}>
          <legend>Where are you now?</legend>
          <div className={s.routes}>
            {data.routes.map((route) => (
              <label key={route.id} className={s.route} data-on={route.id === at || undefined}>
                <input type="radio" name="l5-where" value={route.id} checked={route.id === at} onChange={() => setAt(route.id)} />
                {route.label}
              </label>
            ))}
          </div>
        </fieldset>
        {data.offer ? (
          <p className={s.offer}>
            <i aria-hidden="true" />
            <span>
              <b>{data.offer.text}</b> {data.offer.until}
            </span>
          </p>
        ) : null}
      </div>

      <ol
        className={s.path}
        style={{ "--p": (index + 0.5) / data.tickets.length, "--i": index, "--n": data.tickets.length } as CSSProperties}
      >
        <li className={s.track} aria-hidden="true">
          <i />
        </li>
        {data.tickets.map((ticket, i) => (
          <li key={ticket.id} className={s.stop} data-on={i === index || undefined} data-past={i < index || undefined}>
            <span className={s.dot} aria-hidden="true" />
            <Link href={ticket.href} className={s.ticket} aria-label={`${ticket.name}: ${ticket.amount}${ticket.unit ? ` ${ticket.unit}` : ""}. See what it includes`}>
              <span className={s.body}>
                <span className={s.flag}>{i === index ? "Start here" : ""}</span>
                <b className={s.name}>{ticket.name}</b>
                <span className={s.receive}>{ticket.receive}</span>
              </span>
              <span className={s.stub}>
                <span className={s.meter}>{ticket.meter}</span>
                <span className={s.amount}>
                  {ticket.was ? <s>{ticket.was}</s> : data.offer ? <span aria-hidden="true">{"\u00a0"}</span> : null}
                  <b>{ticket.amount}</b>
                  <small>{ticket.unit || "\u00a0"}</small>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <ul className={s.principles}>
        {data.principles.map((item) => (
          <li key={item.id}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={glyphs[item.id]} />
            </svg>
            {item.text}
          </li>
        ))}
      </ul>

      <Link href="/pricing" className={s.quiet}>
        See what every price includes and excludes
        <Arrow />
      </Link>
    </div>
  );
}
