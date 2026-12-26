"use client";

import { useEffect, useRef, useState } from "react";
import type { FlowStep } from "./data";
import s from "./Flow.module.css";
import { FlowScene } from "./FlowScenes";
import { cx, k, QuietLink } from "./kit";

/**
 * The four-step sequence. Radio inputs carry the state, so arrow keys work and
 * the steps can be chosen without scripts. With scripts it advances slowly on
 * its own while on screen: the timer is the CSS animation under the active
 * step, so hovering, focusing or pausing holds it exactly where it is, and
 * choosing a step stops it.
 */
export function Flow({
  steps,
  link,
  included,
}: {
  steps: FlowStep[];
  link: { label: string; href: string };
  included: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [live, setLive] = useState(false);
  const [seen, setSeen] = useState(false);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const sync = () => setLive(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    const node = root.current;
    const io = node ? new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.45 }) : null;
    if (node && io) io.observe(node);
    return () => {
      motion.removeEventListener("change", sync);
      io?.disconnect();
    };
  }, []);

  const running = auto && live && seen;

  return (
    <div
      ref={root}
      className={s.root}
      data-hold={hold || undefined}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <fieldset className={s.steps}>
        <legend className={k.sr}>The four steps</legend>
        {steps.map((item, i) => (
          <label key={item.id} className={s.step}>
            <input
              className={k.sr}
              type="radio"
              name="l5-flow"
              value={i}
              checked={step === i}
              onChange={() => {
                setStep(i);
                setAuto(false);
              }}
            />
            <span className={s.num}>{String(i + 1).padStart(2, "0")}</span>
            <span className={s.name}>{item.name}</span>
            <span className={s.short}>{item.short}</span>
            {running && step === i ? (
              <i key={step} className={s.timer} onAnimationEnd={() => setStep((n) => (n + 1) % steps.length)} />
            ) : null}
          </label>
        ))}
      </fieldset>

      <div className={s.stage}>
        {steps.map((item, i) => (
          <article key={item.id} className={s.panel} data-i={i} aria-label={`Step ${i + 1}: ${item.name}`}>
            <div className={s.scene}>
              <FlowScene step={item} />
            </div>
            <div className={s.facts}>
              <h3 className={s.title}>
                <span>
                  Step {i + 1} of {steps.length}
                </span>
                {item.name}
              </h3>
              <dl className={s.rows}>
                <div>
                  <dt>We</dt>
                  <dd>{item.we}</dd>
                </div>
                <div>
                  <dt>You</dt>
                  <dd>{item.you}</dd>
                </div>
                {item.takes ? (
                  <div>
                    <dt>Takes</dt>
                    <dd>{item.takes}</dd>
                  </div>
                ) : null}
              </dl>
              <div className={s.price}>
                {item.engagement ? (
                  <>
                    <p className={s.engagement}>{item.engagement.name}</p>
                    <p className={s.amount}>
                      {item.engagement.was ? <s>{item.engagement.was}</s> : null}
                      <b>{item.engagement.price}</b>
                    </p>
                  </>
                ) : (
                  <p className={cx(s.engagement, s.included)}>{included}</p>
                )}
                <p className={s.note}>{item.note}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <footer className={s.foot}>
        <QuietLink href={link.href}>{link.label}</QuietLink>
        {live ? (
          <button type="button" className={s.toggle} onClick={() => setAuto((on) => !on)} aria-pressed={!auto}>
            {auto ? "Pause" : "Play"}
          </button>
        ) : null}
      </footer>
    </div>
  );
}
