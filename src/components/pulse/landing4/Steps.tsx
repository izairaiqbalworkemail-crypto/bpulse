"use client";

import { useEffect, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Rv, reducedMotion, useSeen } from "./bits";
import l from "./l4.module.css";
import s from "./Steps.module.css";

export type Step = { title: string; line: string; receive: string };

/** Four steps the visitor can step or drag through. Each shows what they receive. */
export function Steps({ steps }: { steps: Step[] }) {
  const [at, setAt] = useState(0);
  const [touched, setTouched] = useState(false);
  const [ref, seen] = useSeen<HTMLDivElement>("0px 0px -25% 0px");
  const last = steps.length - 1;
  const step = steps[at];

  useEffect(() => {
    if (!seen || touched || reducedMotion()) return;
    const timer = window.setInterval(() => setAt((value) => (value + 1) % steps.length), 3800);
    return () => window.clearInterval(timer);
  }, [seen, touched, steps.length]);

  const go = (next: number) => {
    setTouched(true);
    setAt(Math.max(0, Math.min(last, next)));
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(last, at + move));
    go(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };
  const scrub = (event: PointerEvent<HTMLDivElement>) => {
    if (event.buttons !== 1) return;
    const box = event.currentTarget.getBoundingClientRect();
    go(Math.floor(((event.clientX - box.left) / box.width) * steps.length));
  };

  return (
    <section id="how" className={`${l.sec} ${s.how}`} aria-labelledby="l4-how-title">
      <div className={l.shell}>
        <Rv className={l.head}>
          <h2 id="l4-how-title" className={l.h2}>
            Four steps. <em>All written.</em>
          </h2>
        </Rv>
        <Rv delay={80}>
          <div ref={ref} className={s.board} style={{ "--at": at / last } as CSSProperties}>
            <div className={s.rail} role="tablist" aria-label="How it works" onKeyDown={keys} onPointerMove={scrub}>
              <span className={s.track} aria-hidden>
                <i />
              </span>
              {steps.map((item, i) => (
                <button
                  key={item.title}
                  type="button"
                  role="tab"
                  id={`l4-step-${i}`}
                  aria-selected={i === at}
                  aria-controls="l4-step-panel"
                  tabIndex={i === at ? 0 : -1}
                  data-done={i <= at ? "" : undefined}
                  className={s.stop}
                  onClick={() => go(i)}
                >
                  <i aria-hidden>{i + 1}</i>
                  <span>{item.title}</span>
                </button>
              ))}
            </div>
            <div id="l4-step-panel" role="tabpanel" aria-labelledby={`l4-step-${at}`} className={s.panel}>
              <span className={s.num} key={"n" + at} aria-hidden>
                0{at + 1}
              </span>
              <p className={s.line} key={"l" + at}>
                {step.line}
              </p>
              <div className={s.ticket} key={"t" + at}>
                <small>You receive</small>
                <p>{step.receive}</p>
              </div>
            </div>
          </div>
        </Rv>
      </div>
    </section>
  );
}
