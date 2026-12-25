"use client";

import Link from "next/link";
import { useState } from "react";
import { Arrow } from "./bits";
import a from "./about.module.css";

export type Belief = { statement: string; proof: string; href: string; check: string };

/** What the studio believes, one large statement at a time. */
export function Beliefs({ beliefs }: { beliefs: Belief[] }) {
  const [at, setAt] = useState(0);
  const go = (move: number) => setAt((n) => (n + move + beliefs.length) % beliefs.length);

  return (
    <div className={a.beliefs} aria-roledescription="carousel" aria-label="What the studio believes">
      <ol className={a.beliefList} aria-live="polite">
        {beliefs.map((belief, n) => (
          <li key={belief.statement} data-c4-panel="" hidden={n !== at}>
            <p className={a.statement}>{belief.statement}</p>
            <div className={a.beliefSide}>
              <p className={a.proof}>{belief.proof}</p>
              <Link href={belief.href} className={a.check}>
                {belief.check}
                <Arrow />
              </Link>
            </div>
          </li>
        ))}
      </ol>
      <div className={a.beliefNav}>
        <button type="button" onClick={() => go(-1)} aria-label="Previous belief">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M17 10H3m6-6-6 6 6 6" />
          </svg>
        </button>
        <div className={a.dots}>
          {beliefs.map((belief, n) => (
            <button
              key={belief.statement}
              type="button"
              aria-label={`Belief ${n + 1} of ${beliefs.length}`}
              aria-current={n === at || undefined}
              onClick={() => setAt(n)}
            />
          ))}
        </div>
        <button type="button" onClick={() => go(1)} aria-label="Next belief">
          <Arrow />
        </button>
      </div>
    </div>
  );
}
