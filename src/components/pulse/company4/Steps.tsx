"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { Arrow } from "./bits";
import a from "./about.module.css";

export type Step = {
  id: string;
  label: string;
  happens: string;
  receive: string;
  sign: string;
};

/** How a project runs, one stage at a time. Arrow keys move between stages. */
export function Steps({ steps, moreHref }: { steps: Step[]; moreHref: string }) {
  const [at, setAt] = useState(0);
  const base = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKey(event: React.KeyboardEvent) {
    const move = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!move) return;
    event.preventDefault();
    const next = (at + move + steps.length) % steps.length;
    setAt(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className={a.steps}>
      <div className={a.stepTabs} role="tablist" aria-label="Stages of a project" onKeyDown={onKey}>
        {steps.map((step, n) => (
          <button
            key={step.id}
            ref={(node) => {
              tabs.current[n] = node;
            }}
            type="button"
            role="tab"
            id={`${base}-t${n}`}
            aria-selected={n === at}
            aria-controls={`${base}-p${n}`}
            tabIndex={n === at ? 0 : -1}
            data-past={n < at || undefined}
            onClick={() => setAt(n)}
          >
            <i aria-hidden="true">{n + 1}</i>
            <span>{step.label}</span>
          </button>
        ))}
      </div>

      {steps.map((step, n) => (
        <div
          key={step.id}
          role="tabpanel"
          id={`${base}-p${n}`}
          aria-labelledby={`${base}-t${n}`}
          className={a.stepPanel}
          data-c4-panel=""
          hidden={n !== at}
        >
          <p className={a.stepHappens}>{step.happens}</p>
          <dl className={a.stepFacts}>
            <div data-k="receive">
              <dt>You receive</dt>
              <dd>{step.receive}</dd>
            </div>
            <div data-k="sign">
              <dt>You sign</dt>
              <dd>{step.sign}</dd>
            </div>
          </dl>
          <div className={a.stepFoot}>
            {n < steps.length - 1 ? (
              <button type="button" onClick={() => setAt(n + 1)}>
                Next: {steps[n + 1].label}
                <Arrow />
              </button>
            ) : (
              <Link href={moreHref}>
                See the whole process
                <Arrow />
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
