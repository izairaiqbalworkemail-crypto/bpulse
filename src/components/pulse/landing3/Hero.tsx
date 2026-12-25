"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { PrimaryAction } from "../landing2/bits";
import { journeys, type Journey } from "../landing2/journeys";
import { usePointerVars, useScrollVars } from "../landing2/motion";
import v from "./v3.module.css";
import s from "./Hero.module.css";

/**
 * The first screen: the visitor's outcome in large type on ink, one action,
 * and the studio's real products composed beside it. The composition and the
 * facts are rendered on the server and passed in.
 */
export function Hero({
  journey,
  onChoose,
  kicker,
  review,
  offerLine,
  stage,
  facts,
}: {
  journey: Journey;
  onChoose: (id: string) => void;
  kicker: string;
  review: string;
  offerLine: string | null;
  stage: ReactNode;
  facts: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLElement>(null);
  usePointerVars(ref);
  useScrollVars(ref);

  /* On a narrow screen the switch scrolls sideways; keep the chosen tab in view. */
  useEffect(() => {
    const row = tabs.current;
    const active = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
  }, [journey.id]);

  const choose = (event: MouseEvent, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onChoose(id);
  };

  return (
    <section ref={ref} id="v3-hero" className={s.hero} aria-labelledby="v3-title">
      <div className={`${v.shell} ${s.grid}`}>
        <div className={s.top}>
          <nav ref={tabs} className={s.switch} aria-label="What brings you here">
            {journeys.map((item) => (
              <a
                key={item.id}
                href={`?goal=${item.id}`}
                aria-current={item.id === journey.id ? "true" : undefined}
                onClick={(event) => choose(event, item.id)}
              >
                {item.tab}
              </a>
            ))}
          </nav>
          <h1 id="v3-title" className={s.title}>
            <span className={s.kicker}>{kicker}</span>{" "}
            <span className={s.big} key={journey.id}>
              <span className={s.row}>
                <span>{journey.headline[0]}</span>
              </span>{" "}
              <span className={`${s.row} ${s.accent}`}>
                <span>{journey.headline[1]}</span>
              </span>
            </span>
          </h1>
          <p className={s.line} key={journey.id}>
            {journey.line}
          </p>
          <div className={s.actions}>
            <PrimaryAction />
            <a href="#products" className={s.quiet}>
              See what we built
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M8 3v10m-4.5-4.5L8 13l4.5-4.5" />
              </svg>
            </a>
          </div>
          <p className={s.review}>{review}</p>
        </div>
        <div className={s.visual}>{stage}</div>
        {offerLine && (
          <p className={s.offer}>
            <i aria-hidden />
            <span>
              {offerLine} <a href="#pricing">See the prices</a>
            </span>
          </p>
        )}
      </div>
      <div className={v.shell}>{facts}</div>
    </section>
  );
}
