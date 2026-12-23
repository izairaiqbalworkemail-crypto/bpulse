"use client";

import { useState } from "react";
import type { ProjectEntry } from "@/content/projects";

/** An illustrative scenario, kept separate from delivery evidence. */
export function Walkthrough({
  flow,
  example,
}: {
  flow: string[];
  example: NonNullable<ProjectEntry["walkthrough"]>;
}) {
  const [current, setCurrent] = useState(0);
  return (
    <figure className="study-flow study-example">
      <figcaption>
        <span className="bp-label">Example</span>
        {example.title}
      </figcaption>
      <ol>
        {flow.map((item, i) => (
          <li key={item}>
            <button
              type="button"
              aria-pressed={i === current}
              onClick={() => setCurrent(i)}
            >
              {item}
            </button>
          </li>
        ))}
      </ol>
      <div className="study-step">
        <p aria-live="polite" aria-atomic="true">
          <span key={current}>{example.steps[current]}</span>
        </p>
        <button
          type="button"
          onClick={() => setCurrent((current + 1) % flow.length)}
        >
          {current === flow.length - 1 ? "Restart ↺" : "Next →"}
        </button>
      </div>
      <details>
        <summary>Why it matters</summary>
        <p>{example.note}</p>
      </details>
    </figure>
  );
}
