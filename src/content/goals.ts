import type { SignalId } from "@/content/signals";
import type { Specialist, Lot } from "@/content/types";
import { ladder, type LadderRung } from "@/content/ladder";
import { allMissionsWithPrice, type MissionWithPrice } from "@/content/missions";
import { specialists } from "@/content/specialists";
import { getLot } from "@/content/lots";

/**
 * The six goals the hero resolves.
 *
 * A goal is the visitor's words ("Integrate AI"). What it resolves to is
 * canonical data and nothing else: a mission on record, the published ladder
 * rung that buys it, the engineers already named on that mission, and a case
 * that shares the condition. No goal carries a hand-written claim.
 *
 * "Automate a workflow" is deliberately absent: the studio has no published
 * mission for it, and inventing one would be a claim the record cannot back.
 */

export type Goal = {
  id: string;
  /** The visitor's words. Shown on the chip. */
  label: string;
  /** The mission this resolves to, or null when the answer is a ladder rung. */
  mission: string | null;
  /** The published rung that buys it, used when there is no mission. */
  ladderId: LadderRung["id"];
  /** Named people, only where no mission supplies them. */
  people?: string[];
  /** A case on record, only where no mission supplies one. */
  evidence?: string | null;
  /** The one-line first move. */
  firstMove: string;
};

export const goals: Goal[] = [
  {
    id: "new-product",
    label: "Build a new product",
    mission: null,
    ladderId: "slice",
    people: ["aneeb"],
    evidence: "myusta",
    firstMove: "One working slice, in production, inside two weeks.",
  },
  {
    id: "ship-stuck",
    label: "Release an existing product",
    mission: "ship-the-last-twenty",
    ladderId: "close",
    firstMove: "A deploy path you can run yourself, and a rollback you have tested.",
  },
  {
    id: "integrate-ai",
    label: "Integrate AI",
    mission: "model-in-the-product",
    ladderId: "slice",
    firstMove: "The model behind a contract the product can depend on.",
  },
  {
    id: "prove-model",
    label: "Evaluate a model",
    mission: "prove-the-model",
    ladderId: "check",
    firstMove: "An eval set drawn from your real cases, with a pass line in writing.",
  },
  {
    id: "hold-production",
    label: "Improve reliability",
    mission: "hold-production",
    ladderId: "check",
    firstMove: "Environment parity and a watch that reaches a person.",
  },
  {
    id: "security-review",
    label: "Pass a security review",
    mission: "compliance-grade",
    ladderId: "close",
    firstMove: "Auth, migrations and contracts written down and testable.",
  },
];

export type ResolvedGoal = {
  goal: Goal;
  mission: MissionWithPrice | null;
  ladder: LadderRung;
  people: Specialist[];
  lot: Lot | null;
  /** What lands. From the mission, or from the rung when there is no mission. */
  deliverables: string[];
  /** The published price, from the ladder, never from here. */
  price: string;
  priceNote: string;
};

function rung(id: LadderRung["id"]): LadderRung {
  const found = ladder.find((item) => item.id === id);
  if (!found) throw new Error(`ladder rung not found: ${id}`);
  return found;
}

function person(id: string): Specialist {
  const found = specialists.find((item) => item.id === id);
  if (!found) throw new Error(`specialist not found: ${id}`);
  return found;
}

export function resolveGoal(goal: Goal): ResolvedGoal {
  const mission = goal.mission
    ? allMissionsWithPrice().find((item) => item.slug === goal.mission) ?? null
    : null;

  const ladder = mission ? rung(mission.ladderId) : rung(goal.ladderId);
  const people = mission ? mission.people : (goal.people ?? []).map(person);
  const evidenceSlug = mission ? mission.proof[0] : goal.evidence;

  return {
    goal,
    mission,
    ladder,
    people,
    lot: evidenceSlug ? getLot(evidenceSlug) : null,
    deliverables: mission ? mission.deliverables : [ladder.body],
    price: ladder.price,
    priceNote: ladder.meter,
  };
}

/** The signals a resolved goal closes. Used by the builder to seed a match. */
export function goalSignals(goal: Goal): SignalId[] {
  const mission = goal.mission
    ? allMissionsWithPrice().find((item) => item.slug === goal.mission) ?? null
    : null;
  return mission ? [...mission.signals] : [];
}