"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ladderPrices, money } from "@/content/ladder";
import { track } from "@/lib/analytics/public";
import { estimateMvpCost, type Existing, type Features } from "./mvp-cost-logic";
import { Money } from "./Money";
import s from "./studio.module.css";

const existingOptions: { value: Existing; label: string; note: string }[] = [
  { value: "none", label: "No code yet", note: "An idea, a spec or a design" },
  { value: "some", label: "Some code exists", note: "It runs, but it is not finished" },
  { value: "stalled", label: "It will not ship", note: "Staging works, production does not" },
];

const featureOptions: { value: Features; label: string; note: string }[] = [
  { value: "one", label: "One thing", note: "A single working feature" },
  { value: "few", label: "A few things", note: "Two to four features" },
  { value: "several", label: "A full product", note: "Five or more features" },
];

const integrationOptions = [
  { value: "accounts", label: "User accounts and access" },
  { value: "payments", label: "Payments or billing" },
  { value: "api", label: "A third-party API" },
  { value: "ai", label: "An AI or LLM feature" },
] as const;

export function MvpCostEstimator() {
  const [existing, setExisting] = useState<Existing>("none");
  const [features, setFeatures] = useState<Features>("one");
  const [integrations, setIntegrations] = useState<string[]>([]);
  const [deadline, setDeadline] = useState(false);

  const estimate = useMemo(
    () => estimateMvpCost({ existing, features, integrations, deadline }),
    [existing, features, integrations, deadline],
  );
  const marked = useRef(false);

  // One completion per visit, on the first change: the tool has no submit.
  const mark = () => {
    if (marked.current) return;
    marked.current = true;
    track("tool.completed", {
      tool: "mvp-cost",
      result: estimate.firstStep.name,
    });
  };

  const toggle = (value: string) => {
    mark();
    setIntegrations((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  };

  const range = estimate.range;
  const span = ladderPrices.closeMax - ladderPrices.closeMin || 1;
  const band = range
    ? {
        left: Math.min(100, Math.max(0, ((range.low - ladderPrices.closeMin) / span) * 100)),
        width: Math.min(100, Math.max(0, ((range.high - range.low) / span) * 100)),
      }
    : null;

  return (
    <section className={`bp-shell ${s.bench}`} aria-label="The calculator">
      <form className={s.sheet} onChange={(event) => event.preventDefault()}>
        <div className={s.sheetHead}>
          <span className={s.sheetTitle}>Four questions</span>
          <span className={s.sheetNote}>Runs in your browser</span>
        </div>
        <div className={s.controls}>
          <fieldset className={s.question}>
            <legend className={s.legend}>
              Where are you starting?
              <span>01</span>
            </legend>
            <div className={s.choices}>
              {existingOptions.map((option) => (
                <label
                  key={option.value}
                  className={`${s.choice} ${existing === option.value ? s.choiceOn : ""}`}
                >
                  <input
                    type="radio"
                    name="existing"
                    value={option.value}
                    checked={existing === option.value}
                    onChange={() => {
                      mark();
                      setExisting(option.value);
                    }}
                  />
                  <span className={s.choiceLabel}>{option.label}</span>
                  <span className={s.choiceNote}>{option.note}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={s.question}>
            <legend className={s.legend}>
              How much are you building?
              <span>02</span>
            </legend>
            <div className={s.choices}>
              {featureOptions.map((option) => (
                <label
                  key={option.value}
                  className={`${s.choice} ${features === option.value ? s.choiceOn : ""}`}
                >
                  <input
                    type="radio"
                    name="features"
                    value={option.value}
                    checked={features === option.value}
                    onChange={() => {
                      mark();
                      setFeatures(option.value);
                    }}
                  />
                  <span className={s.choiceLabel}>{option.label}</span>
                  <span className={s.choiceNote}>{option.note}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={s.question}>
            <legend className={s.legend}>
              What is in scope?
              <span>03</span>
            </legend>
            <div className={s.choices}>
              {integrationOptions.map((option) => (
                <label
                  key={option.value}
                  className={`${s.choice} ${
                    integrations.includes(option.value) ? s.choiceOn : ""
                  }`}
                >
                  <input
                    type="checkbox"
                    name="integrations"
                    value={option.value}
                    checked={integrations.includes(option.value)}
                    onChange={() => toggle(option.value)}
                  />
                  <span className={s.choiceLabel}>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={s.question}>
            <legend className={s.legend}>
              Is there a hard deadline?
              <span>04</span>
            </legend>
            <div className={s.choices}>
              {[
                { value: "flexible", label: "Flexible", on: !deadline },
                { value: "fixed", label: "Yes, a fixed date", on: deadline },
              ].map((option) => (
                <label
                  key={option.value}
                  className={`${s.choice} ${option.on ? s.choiceOn : ""}`}
                >
                  <input
                    type="radio"
                    name="deadline"
                    value={option.value}
                    checked={option.on}
                    onChange={() => {
                      mark();
                      setDeadline(option.value === "fixed");
                    }}
                  />
                  <span className={s.choiceLabel}>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </form>

      <aside className={s.readout} aria-live="polite">
        <div className={s.readoutHead}>
          <span className={s.readoutTitle}>The estimate</span>
          <span className={s.live}>Live</span>
        </div>

        <div className={s.figure}>
          <p className={s.figureLabel}>
            {range ? "Planning range for the full build" : "Fixed price for one feature"}
          </p>
          <p className={s.figureValue}>
            {range ? (
              <>
                <Money value={range.low} />
                <span className={s.affixRange}> – {money(range.high)}</span>
              </>
            ) : (
              estimate.firstStep.price
            )}
          </p>
          <p className={s.figureSub}>
            Start with <strong>{estimate.firstStep.name}</strong>. {estimate.firstStep.why}
          </p>
        </div>

        {band ? (
          <div className={s.band}>
            <div className={s.bandHead}>
              <span className={s.figureLabel}>Inside the published band</span>
              <span className={s.bandValue}>
                {money(range!.low)} – {money(range!.high)}
              </span>
            </div>
            <div className={s.bandTrack}>
              <span
                className={s.bandFill}
                style={
                  {
                    "--left": `${band.left}%`,
                    "--width": `${band.width}%`,
                  } as CSSProperties
                }
              />
            </div>
            <div className={s.bandFoot}>
              <span>{money(ladderPrices.closeMin)}</span>
              <span>{money(ladderPrices.closeMax)}</span>
            </div>
          </div>
        ) : (
          <p className={s.figureSub}>
            One feature is a fixed published price, so there is no range to guess at.
          </p>
        )}

        <div className={s.actions}>
          <Link href={estimate.firstStep.href} className={s.primary}>
            {estimate.firstStep.name} <span aria-hidden="true">→</span>
          </Link>
          <Link href="/read" className={s.secondary}>
            Get a free written read
          </Link>
        </div>

        <details className={s.details}>
          <summary>How this is worked out</summary>
          <ul className={s.detailsList}>
            {estimate.assumptions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      </aside>
    </section>
  );
}
