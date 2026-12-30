"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { track } from "@/lib/analytics/public";
import { compareBuildBuy, type BuildBuyInput } from "./build-vs-buy-logic";
import { Money } from "./Money";
import s from "./studio.module.css";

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
    suffix: "mo",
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

  const maxTotal = Math.max(...result.options.map((option) => option.total), 1);

  return (
    <section className={`bp-shell ${s.bench}`} aria-label="The comparison">
      <form className={s.sheet} onSubmit={(event) => event.preventDefault()}>
        <div className={s.sheetHead}>
          <span className={s.sheetTitle}>Your numbers</span>
          <span className={s.sheetNote}>Examples, not benchmarks</span>
        </div>
        <div className={s.controls}>
          <div className={s.fields}>
            {fields.map((field) => (
              <label key={field.key} className={s.field}>
                <span className={s.fieldLabel}>{field.label}</span>
                <span className={s.fieldHint}>{field.hint}</span>
                <span className={s.inputWrap}>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={field.min}
                    max={field.max}
                    step={field.step ?? 1}
                    value={input[field.key]}
                    onChange={(event) => set(field.key, Number(event.target.value))}
                    className={s.input}
                  />
                  {field.suffix ? <span className={s.affix}>{field.suffix}</span> : null}
                </span>
              </label>
            ))}
          </div>
          <button
            type="button"
            className={s.reset}
            onClick={() => {
              setInput(defaults);
              marked.current = false;
            }}
          >
            Reset to the examples
          </button>
        </div>
      </form>

      <aside className={s.readout} aria-live="polite">
        <div className={s.readoutHead}>
          <span className={s.readoutTitle}>The readout</span>
          <span className={s.live}>Live</span>
        </div>

        <div className={s.figure}>
          <p className={s.figureLabel}>Cheapest per unit of scope</p>
          <p className={s.figureValue}>
            <Money value={result.cheapest.costPerScope} />
          </p>
          <p className={s.figureSub}>
            {result.cheapest.name}, over {input.horizonMonths} months. Divided by the share of the
            scope it actually covers.
          </p>
        </div>

        <div className={s.bars}>
          {result.options.map((option) => {
            const lowest = option.id === result.cheapest.id;
            return (
              <div key={option.id}>
                <div className={s.barTop}>
                  <span className={lowest ? s.barNameWin : s.barName}>{option.name}</span>
                  <span className={s.barValue}>
                    <Money value={option.total} />
                  </span>
                </div>
                <div className={s.barTrack}>
                  <span
                    className={`${s.barFill} ${lowest ? s.barFillWin : ""}`}
                    style={{ "--pct": option.total / maxTotal } as CSSProperties}
                  />
                </div>
                <p className={s.barMeta}>
                  <Money value={option.costPerScope} /> per unit of scope · usable in{" "}
                  {option.monthsToValue} {option.monthsToValue === 1 ? "month" : "months"} ·{" "}
                  {Math.round(option.coverage * 100)}% covered
                </p>
              </div>
            );
          })}
        </div>

        <div className={s.badges}>
          <span className={s.badge}>Lowest per unit of scope · {result.cheapest.name}</span>
          <span className={s.badgeQuiet}>Fastest to usable · {result.fastest.name}</span>
        </div>

        <dl className={s.facts}>
          <div className={s.fact}>
            <dt>Break-even</dt>
            <dd>
              {result.breakEvenMonth !== null ? `${result.breakEvenMonth} months` : "Beyond horizon"}
            </dd>
          </div>
          <div className={s.fact}>
            <dt>Compared over</dt>
            <dd>{input.horizonMonths} months</dd>
          </div>
        </dl>

        <p className={s.verdict}>
          {result.breakEvenMonth !== null ? (
            <>
              If you hire, the running cost passes the studio&rsquo;s fixed price in about{" "}
              <strong>{result.breakEvenMonth} months</strong>. Below that, hiring costs less in cash;
              above it, the fixed price is cheaper and the team keeps costing.
            </>
          ) : (
            <>
              The fixed price is the whole cost of the studio option, so a team&rsquo;s running cost
              never passes it inside this period.
            </>
          )}{" "}
          A product that covers part of the scope is not cheaper because its sticker is smaller.
          Divide its cost by the share it covers before you compare.
        </p>

        <details className={s.details}>
          <summary>The assumptions</summary>
          <ul className={s.detailsList}>
            {result.assumptions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>

        <details className={s.details}>
          <summary>What this leaves out</summary>
          <ul className={s.detailsList}>
            {result.excluded.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>

        <div className={s.actions}>
          <Link href="/read" className={s.primary}>
            Get a free read <span aria-hidden="true">→</span>
          </Link>
          <Link href="/pricing" className={s.secondary}>
            See the published band
          </Link>
        </div>
      </aside>
    </section>
  );
}
