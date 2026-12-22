"use client";

import { useReducedMotion } from "motion/react";

export type FilterOption = {
  id: string;
  label: string;
};

type FilterBarProps = {
  options: FilterOption[];
  value: string;
  onChange: (id: string) => void;
  count: number;
  noun?: string;
  label?: string;
};

/**
 * Filter chips. One row, keyboard reachable, count on the right.
 */
export function FilterBar({
  options,
  value,
  onChange,
  count,
  noun = "in the work",
  label = "Filter the work",
}: Readonly<FilterBarProps>) {
  const reduce = useReducedMotion();

  return (
    <div className="em-filter" role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.id)}
            className={selected ? "em-filter-chip is-on" : "em-filter-chip"}
          >
            {option.label}
          </button>
        );
      })}
      <p
        aria-live="polite"
        className={`em-filter-count ${reduce ? "" : "transition-opacity duration-200"}`}
      >
        {count} {noun}
      </p>
    </div>
  );
}