"use client";

import Link from "next/link";
import { useState } from "react";
import s from "./landing.module.css";

export type StartPlan = {
  id: string;
  label: string;
  engagement: string;
  href: string;
  meter: string;
  price: string;
  was: string | null;
};

/**
 * The picker from the earlier homepage, as one strip in the hero: say what
 * you are building and see the engagement we would start with, its published
 * price and how long it takes. Radio inputs, so it works from the keyboard;
 * without a script the first answer is shown.
 */
export function Start({ plans }: { plans: StartPlan[] }) {
  const [pick, setPick] = useState(plans[0]?.id);
  if (!plans.length) return null;
  return (
    <div className={s.start}>
      <fieldset className={s.startPick}>
        <legend>What are you building?</legend>
        <div>
          {plans.map((plan) => (
            <label key={plan.id} data-on={plan.id === pick || undefined}>
              <input
                type="radio"
                name="l7-start"
                value={plan.id}
                checked={plan.id === pick}
                onChange={() => setPick(plan.id)}
              />
              {plan.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className={s.startPlan} aria-live="polite">
        {plans.map((plan) => (
          <Link key={plan.id} href={plan.href} hidden={plan.id !== pick} className={s.startCard}>
            <span className={s.startName}>
              <span>We would start with</span>
              <b>{plan.engagement}</b>
            </span>
            <span className={s.startPrice}>
              <span>{plan.meter}</span>
              {plan.was ? (
                <s>
                  <span className={s.sr}>Published price </span>
                  {plan.was}
                </s>
              ) : null}
              <b>{plan.price}</b>
            </span>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 10h12M11 5l5 5-5 5" />
            </svg>
            <span className={s.sr}>See what it includes</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
