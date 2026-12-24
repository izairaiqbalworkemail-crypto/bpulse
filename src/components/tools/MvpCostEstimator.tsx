"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { money } from "@/content/ladder";
import { track } from "@/lib/analytics/public";
import { estimateMvpCost, type Existing, type Features } from "./mvp-cost-logic";
import styles from "./mvp-cost.module.css";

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

  return (
    <div className={styles.wrap}>
      <form className={styles.form} onChange={(event) => event.preventDefault()}>
        <fieldset className={styles.field}>
          <legend className={styles.legend}>Where are you starting?</legend>
          <div className={styles.options}>
            {existingOptions.map((option) => (
              <label
                key={option.value}
                className={`${styles.option} ${existing === option.value ? styles.on : ""}`}
              >
                <input
                  type="radio"
                  name="existing"
                  value={option.value}
                  checked={existing === option.value}
                  onChange={() => { mark(); setExisting(option.value); }}
                />
                <span className={styles.optionLabel}>{option.label}</span>
                <span className={styles.optionNote}>{option.note}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend className={styles.legend}>How much are you building?</legend>
          <div className={styles.options}>
            {featureOptions.map((option) => (
              <label
                key={option.value}
                className={`${styles.option} ${features === option.value ? styles.on : ""}`}
              >
                <input
                  type="radio"
                  name="features"
                  value={option.value}
                  checked={features === option.value}
                  onChange={() => { mark(); setFeatures(option.value); }}
                />
                <span className={styles.optionLabel}>{option.label}</span>
                <span className={styles.optionNote}>{option.note}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend className={styles.legend}>What is in scope?</legend>
          <div className={styles.options}>
            {integrationOptions.map((option) => (
              <label
                key={option.value}
                className={`${styles.option} ${
                  integrations.includes(option.value) ? styles.on : ""
                }`}
              >
                <input
                  type="checkbox"
                  name="integrations"
                  value={option.value}
                  checked={integrations.includes(option.value)}
                  onChange={() => toggle(option.value)}
                />
                <span className={styles.optionLabel}>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend className={styles.legend}>Is there a hard deadline?</legend>
          <div className={styles.options}>
            {[
              { value: "flexible", label: "Flexible", on: !deadline },
              { value: "fixed", label: "Yes, a fixed date", on: deadline },
            ].map((option) => (
              <label
                key={option.value}
                className={`${styles.option} ${option.on ? styles.on : ""}`}
              >
                <input
                  type="radio"
                  name="deadline"
                  value={option.value}
                  checked={option.on}
                  onChange={() => { mark(); setDeadline(option.value === "fixed"); }}
                />
                <span className={styles.optionLabel}>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </form>

      <div className={styles.result} aria-live="polite">
        <p className={styles.resultLabel}>Start with</p>
        <p className={styles.stepName}>{estimate.firstStep.name}</p>
        <p className={styles.stepPrice}>{estimate.firstStep.price}</p>
        <p className={styles.stepWhy}>{estimate.firstStep.why}</p>

        {estimate.range ? (
          <div className={styles.range}>
            <p className={styles.rangeLabel}>Full build, planning range</p>
            <p className={styles.rangeValue}>
              {money(estimate.range.low)} – {money(estimate.range.high)}
            </p>
            <p className={styles.rangeNote}>
              Inside the published band. The number for your matter is written before any code.
            </p>
          </div>
        ) : (
          <p className={styles.rangeNote}>
            One feature is a fixed published price, so there is no range to guess at.
          </p>
        )}

        <div className={styles.actions}>
          <Link href={estimate.firstStep.href} className={styles.primary}>
            {estimate.firstStep.name}
            <span aria-hidden="true"> →</span>
          </Link>
          <Link href="/read" className={styles.secondary}>
            Get a free written read
          </Link>
        </div>

        <details className={styles.assumptions}>
          <summary>How this is worked out</summary>
          <ul>
            {estimate.assumptions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}