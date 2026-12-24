"use client";

import { useRef, type MouseEvent } from "react";
import { Assembly } from "./Assembly";
import { PrimaryAction } from "./bits";
import { journeys, type Journey } from "./journeys";
import { usePointerVars, useScrollVars } from "./motion";
import shared from "./landing.module.css";
import s from "./Hero.module.css";

export function Hero({
  journey,
  onChoose,
  offerLine,
}: {
  journey: Journey;
  onChoose: (id: string) => void;
  offerLine: string | null;
}) {
  const ref = useRef<HTMLElement>(null);
  usePointerVars(ref);
  useScrollVars(ref);
  const index = journeys.findIndex((item) => item.id === journey.id);

  const choose = (event: MouseEvent, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onChoose(id);
  };

  return (
    <section ref={ref} className={s.hero} aria-labelledby="l2-title">
      <div className={`${shared.shell} ${s.grid}`}>
        <div className={s.copy}>
          <nav className={s.switch} aria-label="What brings you here" data-index={index}>
            <span className={s.thumb} aria-hidden />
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
          <h1 id="l2-title" className={s.title} key={journey.id}>
            <span className={s.row}>
              <span>{journey.headline[0]}</span>
            </span>{" "}
            <span className={`${s.row} ${s.accent}`}>
              <span>
                {journey.headline[1]}
                <svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden>
                  <path d="M3 9c48-7 96-7 146-3s98 4 148-2" />
                </svg>
              </span>
            </span>
          </h1>
          <p className={s.line} key={journey.id + "-line"}>
            {journey.line}
          </p>
          <div className={s.actions}>
            <PrimaryAction />
          </div>
          {offerLine && (
            <p className={s.offer}>
              <i aria-hidden />
              <span>
                {offerLine} <a href="#pricing">See the prices</a>
              </span>
            </p>
          )}
        </div>
        <div className={s.visual}>
          <Assembly key={journey.id} journey={journey} />
        </div>
      </div>
    </section>
  );
}
