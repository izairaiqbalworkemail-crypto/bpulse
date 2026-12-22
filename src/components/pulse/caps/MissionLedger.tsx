"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { missionCategories } from "@/content/missions";

export type LedgerMission = {
  slug: string;
  category: string;
  /** The card, rendered on the server. */
  card: ReactNode;
};

const options = [
  { id: "all", label: "All" },
  ...missionCategories.map((category) => ({ id: category, label: category })),
];

/**
 * The six engagements, as a collection. The filter narrows by the kind of
 * problem, never by technology.
 */
export function MissionLedger({ missions }: { missions: LedgerMission[] }) {
  const [category, setCategory] = useState<string>("all");
  const shown =
    category === "all"
      ? missions
      : missions.filter((mission) => mission.category === category);

  return (
    <div className="bpc-set">
      <div className="bpc-filter" role="group" aria-label="Filter by kind of problem">
        {options.map((option) => {
          const on = option.id === category;
          const count =
            option.id === "all"
              ? missions.length
              : missions.filter((mission) => mission.category === option.id).length;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={on}
              onClick={() => setCategory(option.id)}
              className={on ? "bpc-filter-btn is-on" : "bpc-filter-btn"}
            >
              {option.label}
              <span className="bpc-filter-count">{count}</span>
            </button>
          );
        })}
        <span className="bp-sr" aria-live="polite">
          {shown.length} shown
        </span>
      </div>

      <ul className="bpc-cards">
        {shown.map((mission) => (
          <li key={mission.slug} className="bpc-card">
            {mission.card}
          </li>
        ))}
      </ul>

      {shown.length === 0 ? (
        <div className="bpc-set-empty">
          <p>Nothing in this category yet.</p>
          <Link href="/start" className="bp-link">
            Describe the problem and we will name the closest one
          </Link>
        </div>
      ) : null}
    </div>
  );
}
