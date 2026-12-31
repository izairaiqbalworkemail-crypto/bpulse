"use client";

import { useSyncExternalStore, useState } from "react";
import type { Worksheet as Kind } from "@/content/guide-notes";
import { cities, sharedHours, quoteTotal, scoreCases } from "./calculations";
import s from "./article.module.css";

const defaults = {
  quotes: [18000, 2000, 450, 21000, 0, 250],
  score: [31, 6, 3],
};
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function Numbers({ kind }: { kind: "quotes" | "score" }) {
  const quotes = kind === "quotes";
  const [values, setValues] = useState(() => defaults[kind].map(String));
  const fields = quotes
    ? ["Base price", "Extra one-time work", "Monthly support"]
    : ["Pass · 2 points", "Partial · 1 point", "Fail · 0 points"];
  const valid = (value: string) => /^\d{1,9}$/.test(value);
  const [a, b, c, d, e, f] = values.map(Number);
  const first = quoteTotal(a, b, c),
    second = quoteTotal(d, e, f);
  const scored = scoreCases(a, b, c);
  const money = (v: number) => currency.format(v);
  return (
    <>
      <h2>{quotes ? "Compare two quotes" : "Score an AI test"}</h2>
      <p>
        {quotes
          ? "Try both proposals in whole US dollars. Add only work excluded from the base price. Each total includes 12 months of support."
          : "Mark a full answer as 2, a useful but incomplete answer as 1 and a failure as 0. Divide the points earned by twice the number of cases."}
      </p>
      <div className={s.figures}>
        {(quotes ? ["Quote A", "Quote B"] : ["Case counts"]).map((group, g) => (
          <fieldset key={group}>
            <legend>{group}</legend>
            {fields.map((name, i) => {
              const index = g * 3 + i;
              return (
                <label key={name}>
                  <span>{name}</span>
                  <input
                    inputMode="numeric"
                    maxLength={9}
                    value={values[index]}
                    aria-invalid={!valid(values[index])}
                    onChange={(e) =>
                      setValues(
                        values.map((x, j) => (j === index ? e.target.value : x))
                      )
                    }
                  />
                </label>
              );
            })}
          </fieldset>
        ))}
      </div>
      <div className={s.output} role="status">
        {!values.every(valid) ? (
          "Enter a whole number of zero or more in every field."
        ) : quotes ? (
          <>
            <strong>
              {first === second
                ? "Both quotes cost the same"
                : (first < second ? "A" : "B") +
                  " costs " +
                  money(Math.abs(first - second)) +
                  " less in year one"}
            </strong>
            <span>
              Quote A · {money(first)} &nbsp; / &nbsp; Quote B · {money(second)}
            </span>
          </>
        ) : scored ? (
          <>
            <strong>
              {Number(scored.score.toFixed(2))}% of possible points
            </strong>
            <span>
              {scored.count} cases · {c} failed. Inspect any high-risk misses
              separately.
            </span>
          </>
        ) : (
          "Add at least one case."
        )}
      </div>
      <button
        className={s.reset}
        type="button"
        onClick={() => setValues(defaults[kind].map(String))}
      >
        Restore example
      </button>
    </>
  );
}

const subscribe = () => () => {};
const localDate = () => new Date().toLocaleDateString("sv-SE");
function Hours() {
  const [city, setCity] = useState<keyof typeof cities>("London");
  const today = useSyncExternalStore(subscribe, localDate, () => "2027-01-05");
  const [selection, setDate] = useState<string | null>(null);
  const date = selection ?? today;
  const [start, setStart] = useState(9);
  const [lahore, setLahore] = useState(9);
  const window = sharedHours(city, date, start, lahore);
  const hours = Array.from({ length: 11 }, (_, i) => i + 5).map((n) => (
    <option key={n} value={n}>
      {String(n).padStart(2, "0")}:00
    </option>
  ));
  return (
    <>
      <h2>Shared hours with Lahore</h2>
      <p>
        Choose the date and the local start of each eight-hour shift. This
        assumes both teams are working that day.
      </p>
      <div className={s.schedule}>
        <label>
          City
          <select
            value={city}
            onChange={(e) => setCity(e.target.value as keyof typeof cities)}
          >
            {Object.keys(cities).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Working date
          <input
            type="date"
            value={date}
            min="2020-01-01"
            max="2035-12-31"
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          {city} starts
          <select
            value={start}
            onChange={(e) => setStart(Number(e.target.value))}
          >
            {hours}
          </select>
        </label>
        <label>
          Lahore starts
          <select
            value={lahore}
            onChange={(e) => setLahore(Number(e.target.value))}
          >
            {hours}
          </select>
        </label>
      </div>
      <div role="status" className={s.output}>
        {!window || date < "2020-01-01" || date > "2035-12-31" ? (
          "Choose a date between 2020 and 2035."
        ) : window.hours ? (
          <>
            <strong>
              {window.hours} shared hour{window.hours === 1 ? "" : "s"}
            </strong>
            <span>
              {city} · {window.city} &nbsp; / &nbsp; Lahore · {window.lahore}
            </span>
          </>
        ) : (
          <>
            <strong>No shared hours</strong>
            <span>Try a different shift or plan a written handover.</span>
          </>
        )}
      </div>
    </>
  );
}

export function Worksheet({ kind }: { kind: Kind }) {
  return (
    <div className={s.sheet}>
      <span className={s.caption}>
        {kind === "hours"
          ? "Time zone planner"
          : "Illustrative numbers · Edit to try your own"}
      </span>
      {kind === "hours" ? <Hours /> : <Numbers kind={kind} />}
      <noscript>Enable JavaScript to change the example.</noscript>
    </div>
  );
}
