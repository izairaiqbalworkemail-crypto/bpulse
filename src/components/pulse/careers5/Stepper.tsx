"use client";

import { useState, type KeyboardEvent } from "react";
import type { Step } from "./data";
import s from "./c5.module.css";

/**
 * The process in detail. One step is open at a time; without scripts every
 * step is shown (the page adds a noscript rule for `data-c5-panel`).
 */
export function Stepper({ steps }: { steps: Step[] }) {
  const [at, setAt] = useState(0);

  function showPanel(index: number) {
    setAt(index);
    requestAnimationFrame(() => {
      document.getElementById(`c5-panel-${steps[index].id}`)?.focus();
    });
  }

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const move = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 0;
    if (!move) return;
    event.preventDefault();
    const next = (at + move + steps.length) % steps.length;
    setAt(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };

  return (
    <div className={s.stepper}>
      <div className={s.rail} role="tablist" aria-label="Hiring steps" aria-orientation="vertical" onKeyDown={onKey}>
        {steps.map((step, index) => (
          <button
            key={step.id}
            type="button"
            role="tab"
            id={`c5-tab-${step.id}`}
            aria-selected={index === at}
            aria-controls={`c5-panel-${step.id}`}
            tabIndex={index === at ? 0 : -1}
            data-s={index < at ? "done" : index === at ? "on" : "todo"}
            onClick={() => setAt(index)}
          >
            <i aria-hidden="true" />
            <span>{step.tag}</span>
            <b>{step.title}</b>
          </button>
        ))}
      </div>

      <div className={s.panels}>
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
            <header>
              <div>
                <p className={s.panelTag}>
                  <b>{step.tag}</b>
                  {index + 1} / {steps.length}
                </p>
                <h3>{step.title}</h3>
              </div>
              <p className={s.proves}>
                <span>{index === 0 ? "What it takes" : "What it proves"}</span>
                {step.proves}
              </p>
            </header>
            <dl className={s.triple}>
              <div>
                <dt>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
                    <path d="M5.5 6h5M5.5 8.5h5M5.5 11h3" />
                  </svg>
                  What happens
                </dt>
                <dd>{step.happens}</dd>
              </div>
              <div>
                <dt>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 13l1-3.5L10.5 3 13 5.5 6.5 12 3 13z" />
                  </svg>
                  What you do
                </dt>
                <dd>{step.you}</dd>
              </div>
              <div>
                <dt>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M2.5 4.5h11v7h-11zM2.5 5l5.5 4 5.5-4" />
                  </svg>
                  What you hear back
                </dt>
                <dd>{step.hear}</dd>
              </div>
            </dl>
            <footer>
              <button type="button" onClick={() => showPanel(index - 1)} disabled={index === 0}>
                Previous
              </button>
              <span aria-hidden="true">
                {steps.map((item, i) => (
                  <i key={item.id} data-on={i <= index || undefined} />
                ))}
              </span>
              <button type="button" onClick={() => showPanel(index + 1)} disabled={index === steps.length - 1}>
                Next step
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </button>
            </footer>
          </div>
        ))}
      </div>
    </div>
  );
}
