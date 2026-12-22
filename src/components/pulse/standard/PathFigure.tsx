"use client";

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { GateArt, LoopArt } from "./art";

export type PathStep = {
  /** Anchor and element id: gate-0 … gate-4, then review. */
  id: string;
  kind: "gate" | "review";
  kicker: string;
  /** The kicker as it sits under the drawing, where there is less room. */
  short?: string;
  title: string;
  lead: string;
  facts: readonly { label: string; text: string; strong?: boolean }[];
  /** An in-page link offered with this step. */
  more?: { href: string; label: string };
};

/**
 * The path is the navigation. Every step and its detail is in the document
 * from the server; this only decides which one is showing. Without script the
 * stylesheet lays all six details out in order instead.
 */
export function PathFigure({ steps }: { steps: readonly PathStep[] }) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // A link to #gate-4 (or #review) opens that step. Read before paint: the
  // site frame scrolls to the anchor and then clears it from the address.
  useLayoutEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      const index = steps.findIndex((step) => step.id === id);
      if (index >= 0) setActive(index);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [steps]);

  const select = useCallback(
    (index: number, focus = false) => {
      const next = (index + steps.length) % steps.length;
      setActive(next);
      const button = buttons.current[next];
      if (!button) return;
      if (focus) button.focus({ preventScroll: true });
      // On the vertical path an earlier detail folds away above the one just
      // opened; once it has, make sure the chosen step is still on screen.
      window.setTimeout(() => {
        const box = button.getBoundingClientRect();
        if (box.top < 76 || box.top > window.innerHeight - 120) {
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({
            top: window.scrollY + box.top - 88,
            behavior: reduce ? "auto" : "smooth",
          });
        }
      }, 380);
    },
    [steps.length],
  );

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: steps.length - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    select(moves[event.key], true);
  };

  return (
    <div
      className="bpg-fig"
      data-active={steps[active].kind}
      style={{ "--bpg-i": active, "--bpg-n": steps.length } as CSSProperties}
    >
      <div className="bpg-track" aria-hidden="true">
        <span className="bpg-track-done" />
        <span className="bpg-marker" />
      </div>

      <ol className="bpg-steps">
        {steps.map((step, index) => {
          const on = index === active;
          const next = steps[(index + 1) % steps.length];
          return (
            <li
              key={step.id}
              className={`bpg-step bpg-step-${step.kind}${on ? " is-on" : ""}${index < active ? " is-past" : ""}`}
              style={{ "--bpg-c": index + 1 } as CSSProperties}
            >
              <button
                ref={(node) => {
                  buttons.current[index] = node;
                }}
                type="button"
                id={step.id}
                className="bpg-tab"
                aria-pressed={on}
                aria-controls={`${step.id}-detail`}
                onClick={() => select(index)}
                onKeyDown={(event) => onKey(event, index)}
              >
                <span className="bpg-tab-art">
                  {step.kind === "gate" ? <GateArt index={index} /> : <LoopArt />}
                </span>
                <span className="bpg-tab-text">
                  <span className="bpg-tab-kicker">{step.short ?? step.kicker}</span>
                  <span className="bpg-tab-title">{step.title}</span>
                </span>
                <span className="bpg-tab-mark" aria-hidden="true" />
              </button>

              <div
                id={`${step.id}-detail`}
                className="bpg-panel"
                role="group"
                aria-labelledby={step.id}
              >
                <div className="bpg-panel-clip">
                  <div className="bpg-panel-in">
                    <div className="bpg-panel-lead">
                      <p className="bp-label">{step.kicker}</p>
                      <h3 className="bpg-panel-title">{step.title}</h3>
                      <p className="bpg-panel-say">{step.lead}</p>
                      {step.more ? (
                        <p>
                          <a className="bpg-more" href={step.more.href}>
                            {step.more.label}
                          </a>
                        </p>
                      ) : null}
                    </div>
                    <dl className={`bpg-facts bpg-facts-${step.facts.length}`}>
                      {step.facts.map((fact) => (
                        <div key={fact.label} className={fact.strong ? "is-strong" : undefined}>
                          <dt>{fact.label}</dt>
                          <dd>{fact.text}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="bpg-panel-foot">
                      <button
                        type="button"
                        className="bpg-next"
                        onClick={() => select(index + 1, true)}
                      >
                        <span className="bpg-next-way">
                          {step.kind === "review" ? "Back to the start" : "Next"}
                        </span>
                        <span className="bpg-next-name">
                          {next.kind === "review" ? (
                            next.title
                          ) : (
                            <>
                              {next.kicker}
                              <span className="bpg-next-title"> · {next.title}</span>
                            </>
                          )}
                        </span>
                        <span className="bpg-next-arrow" aria-hidden="true">
                          →
                        </span>
                      </button>
                    </p>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <noscript>
        <style>{`.bpg-fig .bpg-panel{grid-row:calc(3 + var(--bpg-c));grid-template-rows:1fr;visibility:visible;opacity:1;transform:none}.bpg-fig .bpg-track,.bpg-fig .bpg-next,.bpg-fig .bpg-tab-mark{display:none}`}</style>
      </noscript>
    </div>
  );
}
