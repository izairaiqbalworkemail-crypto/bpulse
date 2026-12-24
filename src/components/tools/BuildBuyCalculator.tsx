"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { track } from "@/lib/analytics/public";
import {
  compareBuildBuy,
  usd,
  type BuildBuyInput,
} from "./build-vs-buy-logic";
import styles from "./build-vs-buy.module.css";

/**
 * The inputs are the buyer's own. The defaults are examples, not benchmarks:
 * every field says so and every one can be changed.
 */
const defaults: BuildBuyInput = {
  teamSize: 2,
  engineerCost: 60_000,
  hireMonths: 3,
  projectMonths: 9,
  agencyQuote: 60_000,
  managementHours: 4,
  managementRate: 120,
  buyAnnual: 12_000,
  buySetupMonths: 2,
  buyCoverage: 70,
  horizonMonths: 12,
};

type Field = {
  key: keyof BuildBuyInput;
  label: string;
  hint: string;
  step?: number;
  min: number;
  max: number;
  suffix?: string;
};

const fields: Field[] = [
  { key: "teamSize", label: "Engineers to hire", hint: "The team the build needs", min: 1, max: 20 },
  {
    key: "engineerCost",
    label: "Cost per engineer, per year",
    hint: "Fully loaded: salary, tax, tools, equipment",
    step: 1000,
    min: 0,
    max: 1_000_000,
  },
  {
    key: "hireMonths",
    label: "Months to hire and ramp",
    hint: "From starting to hire to a productive engineer",
    min: 0,
    max: 24,
  },
  {
    key: "projectMonths",
    label: "Months to build",
    hint: "Once the team is in place",
    min: 1,
    max: 60,
  },
  {
    key: "agencyQuote",
    label: "The studio's fixed price",
    hint: "The written price for the same scope",
    step: 1000,
    min: 0,
    max: 10_000_000,
  },
  {
    key: "managementHours",
    label: "Your management time",
    hint: "Hours per week you would spend running it",
    min: 0,
    max: 80,
  },
  {
    key: "managementRate",
    label: "Your hour, blended",
    hint: "What your own time is worth, in dollars",
    step: 10,
    min: 0,
    max: 1000,
  },
  {
    key: "buyAnnual",
    label: "Product license, per year",
    hint: "The annual cost of the product you would buy",
    step: 500,
    min: 0,
    max: 10_000_000,
  },
  {
    key: "buySetupMonths",
    label: "Months to configure it",
    hint: "Before it is usable for the team",
    min: 0,
    max: 24,
  },
  {
    key: "buyCoverage",
    label: "Share of the scope it covers",
    hint: "The rest has to be built or worked around",
    min: 1,
    max: 100,
    suffix: "%",
  },
  {
    key: "horizonMonths",
    label: "Compare over",
    hint: "The period the totals cover",
    min: 3,
    max: 60,
    suffix: "months",
  },
];

export function BuildBuyCalculator() {
  const [input, setInput] = useState<BuildBuyInput>(defaults);
  const result = useMemo(() => compareBuildBuy(input), [input]);
  const marked = useRef(false);

  const set = (key: keyof BuildBuyInput, value: number) => {
    // One completion per visit, on the first change: the tool has no submit.
    if (!marked.current) {
      marked.current = true;
      track("tool.completed", { tool: "build-vs-buy", result: result.cheapest.id });
    }
    setInput((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className={styles.wrap}>
      <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
        <div className={styles.grid}>
          {fields.map((field) => (
            <label key={field.key} className={styles.field}>
              <span className={styles.label}>{field.label}</span>
              <span className={styles.inputRow}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={field.min}
                  max={field.max}
                  step={field.step ?? 1}
                  value={input[field.key]}
                  onChange={(event) => set(field.key, Number(event.target.value))}
                  className={styles.input}
                />
                {field.suffix ? <span className={styles.suffix}>{field.suffix}</span> : null}
              </span>
              <span className={styles.hint}>{field.hint}</span>
            </label>
          ))}
        </div>
        <p className={styles.example}>
          These are example inputs, not benchmarks. Change every one to your own
          numbers.
        </p>
      </form>

      <div className={styles.results} aria-live="polite">
        {result.options.map((option) => {
          const cheap = option.id === result.cheapest.id;
          const fast = option.id === result.fastest.id;
          return (
            <article
              key={option.id}
              className={`${styles.option} ${cheap ? styles.cheap : ""}`}
            >
              <header className={styles.optionHead}>
                <h2 className={styles.optionName}>{option.name}</h2>
                <span className={styles.badges}>
                  {cheap ? <span className={styles.badge}>Lowest per unit of scope</span> : null}
                  {fast ? <span className={styles.badgeQuiet}>Fastest to usable</span> : null}
                </span>
              </header>
              <p className={styles.total}>{usd(option.total)}</p>
              <p className={styles.perScope}>
                {usd(option.costPerScope)} per unit of the full scope
              </p>
              <dl className={styles.facts}>
                <div>
                  <dt>Usable in</dt>
                  <dd>
                    {option.monthsToValue} {option.monthsToValue === 1 ? "month" : "months"}
                  </dd>
                </div>
                <div>
                  <dt>Scope covered</dt>
                  <dd>{Math.round(option.coverage * 100)}%</dd>
                </div>
              </dl>
              <p className={styles.note}>{option.note}</p>
            </article>
          );
        })}
      </div>

      <div className={styles.read}>
        <h2 className={styles.readTitle}>How to read it</h2>
        <p>
          The cheapest option per unit of scope is{" "}
          <strong>{result.cheapest.name}</strong>. The fastest to something usable is{" "}
          <strong>{result.fastest.name}</strong>. Those are not always the same answer,
          and the difference is the decision.
        </p>
        {result.breakEvenMonth !== null ? (
          <p>
            If you hire, the running cost passes the studio&apos;s fixed price in about{" "}
            <strong>{result.breakEvenMonth} months</strong>. Below that, hiring costs less
            in cash; above it, the fixed price is cheaper and the team keeps costing.
          </p>
        ) : (
          <p>
            The fixed price is the whole cost of the studio option, so the running cost of
            a team never passes it inside this period.
          </p>
        )}
        <p>
          A product that covers part of the scope is not cheaper because its sticker is
          smaller. Divide its cost by the share it covers before you compare.
        </p>
      </div>

      <details className={styles.assumptions}>
        <summary>The assumptions behind these numbers</summary>
        <ul>
          {result.assumptions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </details>

      <details className={styles.assumptions}>
        <summary>What this model leaves out</summary>
        <ul>
          {result.excluded.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </details>

      <p className={styles.next}>
        If the studio option is the one you are weighing, the published band is{" "}
        <Link href="/pricing">$18,000 to $95,000</Link> for a full project, and a first
        release is <Link href="/first-slice">$7,500</Link> for one working feature.
      </p>
    </div>
  );
}