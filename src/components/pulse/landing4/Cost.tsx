"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { Arrow, Book, Rv } from "./bits";
import type { Rung } from "./data";
import l from "./l4.module.css";
import s from "./Cost.module.css";

/** Choose a starting point; see the engagement, how long it takes and its published price. */
export function Cost({ options, offer }: { options: Rung[]; offer: string | null }) {
  const [at, setAt] = useState(0);
  const rung = options[at];
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const next = (at + move + options.length) % options.length;
    setAt(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };

  return (
    <section id="cost" className={`${l.sec} ${s.cost}`} aria-labelledby="l4-cost-title">
      <div className={`${l.shell} ${s.grid}`}>
        <Rv className={s.words}>
          <h2 id="l4-cost-title" className={l.h2}>
            What will it <em>cost?</em>
          </h2>
          <p className={l.lede}>Prices are published and the same for everyone.</p>
          {offer && <p className={s.offer}>{offer}</p>}
        </Rv>
        <Rv delay={100} className={s.tool}>
          <div className={s.choices} role="radiogroup" aria-label="Where do you want to start?" onKeyDown={keys}>
            {options.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={i === at}
                tabIndex={i === at ? 0 : -1}
                className={s.choice}
                onClick={() => setAt(i)}
              >
                {item.name}
              </button>
            ))}
          </div>
          <div className={s.ticket} aria-live="polite">
            <div className={s.stub} key={rung.id}>
              <small>{rung.meter}</small>
              <strong>{rung.price}</strong>
              {rung.was && <s>{rung.was}</s>}
            </div>
            <div className={s.act}>
              <Book tone="ink" />
              <Link href="/pricing" className={l.more}>
                All prices <Arrow />
              </Link>
            </div>
          </div>
        </Rv>
      </div>
    </section>
  );
}
