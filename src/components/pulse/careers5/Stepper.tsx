"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import type { Step } from "./data";
import { StepArt } from "./Path";
import s from "./c5.module.css";

export function Stepper({ steps }: { steps: Step[] }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Only advance at the visitor's request. Reading or focusing a panel pauses the tour.
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setAt((current) => (current + 1) % steps.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [playing, steps.length]);

  function select(index: number) {
    setPlaying(false);
    setAt(index);
  }

  function showPanel(index: number) {
    select(index);
    requestAnimationFrame(() => {
      document.getElementById(`c5-panel-${steps[index].id}`)?.focus();
    });
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const count = steps.length;
    const indices: Record<string, number> = {
      ArrowDown: (at + 1) % count,
      ArrowRight: (at + 1) % count,
      ArrowUp: (at + count - 1) % count,
      ArrowLeft: (at + count - 1) % count,
      Home: 0,
      End: count - 1,
    };
    const next = indices[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  }

  return (
    <div className={s.stepper}>
      <div className={s.rail} role="tablist" aria-label="Hiring steps" onKeyDown={onKey}>
        {steps.map((step, index) => (
          <button
            key={step.id}
            type="button"
            role="tab"
            id={`c5-tab-${step.id}`}
            aria-selected={index === at}
            aria-controls={`c5-panel-${step.id}`}
            aria-label={`${step.tag} · ${step.short}`}
            tabIndex={index === at ? 0 : -1}
            data-s={index < at ? "done" : index === at ? "on" : "todo"}
            onClick={() => select(index)}
          >
            <i aria-hidden="true" />
            <span>{step.tag}</span>
            <b>{step.short}</b>
          </button>
        ))}
      </div>
      <div onFocus={() => setPlaying(false)}>
        {steps.map((step, index) => (
          <div
            key={step.id}
            role="tabpanel"
            tabIndex={0}
            id={`c5-panel-${step.id}`}
            aria-labelledby={`c5-tab-${step.id}`}
            className={s.panel}
            data-c5-panel
            data-off={index !== at || undefined}
          >
            <div className={s.summary}>
              <StepArt id={step.id} />
              <dl>
                {step.rows.map((row) => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className={s.detail}>
              <h3>{step.title}</h3>
              <p>{step.proves}</p>
              <dl>
                <dt>What happens</dt>
                <dd>{step.happens}</dd>
                <dt>Your part</dt>
                <dd>{step.you}</dd>
                <dt>What follows</dt>
                <dd>{step.hear}</dd>
              </dl>
              <div className={s.paging}>
                <button type="button" onClick={() => showPanel(index - 1)} disabled={index === 0}>
                  ← Previous
                </button>
                <span>
                  {index + 1} / {steps.length}
                </span>
                <button
                  type="button"
                  onClick={() => showPanel(index + 1)}
                  disabled={index === steps.length - 1}
                >
                  Next step →
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <button type="button" className={s.play} onClick={() => setPlaying(!playing)}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d={playing ? "M3 2h4v12H3zm6 0h4v12H9z" : "M3 1v14l11-7z"} />
        </svg>
        {playing ? "Pause" : "Play overview"}
      </button>
    </div>
  );
}
