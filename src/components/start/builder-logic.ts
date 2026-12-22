import type { SignalId } from "@/content/signals";
import type { MissionWithPrice } from "@/content/missions";
import { allMissionsWithPrice } from "@/content/missions";
import { goals } from "@/content/goals";
import { BUDGET_BANDS } from "@/content/budgets";

/**
 * The mission builder's matching rules.
 *
 * Deterministic, published, and small. Three inputs, weighted:
 *
 *   - a condition the visitor recognises that a mission closes        +2
 *   - a constraint that names a known risk the mission closes          +2
 *   - the stage they are at, which is where the mission usually starts +1
 *   - the goal they named, when it resolves to a mission               +1
 *
 * A constraint scores with a condition because it is specific evidence. A
 * stage is a weak prior, so it scores for less. Nothing else scores. There is
 * no model, no hidden weight, and no percentage: the brief shows the reasons
 * it used, and the visitor can argue with them.
 */

export type StageId = "idea" | "prototype" | "unshipped" | "shipped";

export const stages: { id: StageId; label: string; detail: string }[] = [
  { id: "idea", label: "An idea, no code", detail: "Nothing built yet." },
  { id: "prototype", label: "A prototype", detail: "It works in a demo." },
  {
    id: "unshipped",
    label: "A build that will not ship",
    detail: "It looks finished. It is not.",
  },
  {
    id: "shipped",
    label: "A shipped product",
    detail: "It is live and something is wrong with it.",
  },
];

/** The conditions a visitor can recognise, in our voice. */
export const conditions: { id: SignalId; group: string; label: string }[] = [
  { id: "staging-only", group: "Shipping", label: "It only runs on staging" },
  { id: "no-deploy-path", group: "Shipping", label: "There is no path to production" },
  { id: "manual-release", group: "Shipping", label: "Shipping is a manual ritual" },
  { id: "no-rollback", group: "Shipping", label: "There is no rollback" },
  { id: "no-observability", group: "Production", label: "Nothing watches it run" },
  { id: "env-drift", group: "Production", label: "Staging and production have drifted" },
  { id: "third-party-sprawl", group: "Production", label: "The integrations will not hold" },
  { id: "auth-undocumented", group: "Production", label: "Auth is wired and undocumented" },
  { id: "notebook-only", group: "Intelligence", label: "The model lives in a notebook" },
  { id: "no-evals", group: "Intelligence", label: "Nobody can tell when the model is wrong" },
  { id: "hallucination-unguarded", group: "Intelligence", label: "A wrong answer reaches a user" },
  { id: "single-point-knowledge", group: "Ownership", label: "One person knows the whole picture" },
  { id: "dev-departed", group: "Ownership", label: "The person who built it has gone" },
  { id: "no-release-owner", group: "Ownership", label: "Nobody owns the release" },
];

export const conditionGroups = ["Shipping", "Production", "Intelligence", "Ownership"] as const;

export const constraints = [
  {
    id: "security-review",
    label: "A security or compliance review is coming",
    mission: "compliance-grade",
  },
  {
    id: "integrations",
    label: "Third-party integrations are involved",
    mission: "hold-production",
  },
  { id: "repo-access", label: "We can give you read access to the repository", mission: null },
  { id: "prod-access", label: "We can grant production access", mission: null },
  { id: "deadline", label: "There is a hard deadline", mission: null },
  {
    id: "no-eng",
    label: "There will be no engineer in-house after handover",
    mission: "keep-the-capability",
  },
] as const;

export type ConstraintId = (typeof constraints)[number]["id"];

export const timings = [
  "This month",
  "This quarter",
  "Exploring",
  "I do not know yet",
] as const;

export const budgets = [...BUDGET_BANDS] as const;

export type BuilderAnswers = {
  goalText: string;
  goalId: string | null;
  stage: StageId | null;
  conditions: SignalId[];
  constraints: ConstraintId[];
  timing: string | null;
  budget: string | null;
};

export const emptyAnswers: BuilderAnswers = {
  goalText: "",
  goalId: null,
  stage: null,
  conditions: [],
  constraints: [],
  timing: null,
  budget: null,
};

/** Which missions a stage usually opens. */
const stageMissions: Record<StageId, string[]> = {
  idea: ["model-in-the-product"],
  prototype: ["model-in-the-product", "prove-the-model"],
  unshipped: ["ship-the-last-twenty", "hold-production", "compliance-grade"],
  shipped: ["hold-production", "prove-the-model", "keep-the-capability"],
};

export type BuilderMatch = {
  mission: MissionWithPrice;
  score: number;
  reasons: string[];
  shared: SignalId[];
};

export type BuilderResult = {
  matches: BuilderMatch[];
  /** True when the answers are enough to name something. */
  ready: boolean;
  /** Why nothing matched, when nothing did. */
  emptyReason: string | null;
};

export function matchMissions(
  answers: BuilderAnswers,
  missions: MissionWithPrice[] = allMissionsWithPrice(),
): BuilderResult {
  const goal = answers.goalId ? goals.find((item) => item.id === answers.goalId) : undefined;
  const picked = new Set(answers.conditions);
  const named = new Set<string>();
  for (const id of answers.constraints) {
    const found = constraints.find((item) => item.id === id);
    if (found && found.mission) named.add(found.mission);
  }

  const enough = answers.conditions.length > 0 || answers.stage !== null || Boolean(goal);

  if (!enough) {
    return { matches: [], ready: false, emptyReason: null };
  }

  const scored = missions
    .map((mission) => {
      const shared = mission.signals.filter((signal) => picked.has(signal));
      const stageHit = answers.stage ? stageMissions[answers.stage].includes(mission.slug) : false;
      const goalHit = goal?.mission === mission.slug;
      const constraintHit = named.has(mission.slug);

      const score =
        shared.length * 2 + (constraintHit ? 2 : 0) + (stageHit ? 1 : 0) + (goalHit ? 1 : 0);

      const reasons: string[] = [];
      if (shared.length > 0) {
        reasons.push(
          `${shared.length} of the conditions you picked ${shared.length === 1 ? "closes" : "close"} this mission.`,
        );
      }
      if (goalHit) reasons.push("This is the mission your goal resolves to.");
      if (stageHit) reasons.push("The stage you are at is where this mission usually starts.");
      if (constraintHit) reasons.push("A constraint you named is the risk this mission closes.");

      return { mission, score, reasons, shared };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (scored.length === 0) {
    const rungOnly = goal && goal.mission === null;
    return {
      matches: [],
      ready: false,
      emptyReason: rungOnly
        ? "Your goal resolves to a published offer rather than a mission: The First Slice, one working slice in production inside two weeks. There is no mission on record for a product that does not exist yet."
        : "Nothing on record shares what you described. That is the honest answer, and the Read is how we name a condition we have not seen before.",
    };
  }

  return { matches: scored, ready: true, emptyReason: null };
}

/**
 * The plan the brief shows. Taken from the mission's own deliverables and
 * prerequisites — never written here.
 */
export function buildPlan(mission: MissionWithPrice) {
  return {
    deliverables: mission.deliverables.slice(0, 4),
    acceptance: mission.acceptance.slice(0, 3),
    prerequisites: mission.prerequisites,
    boundaries: mission.boundaries.slice(0, 2),
    unknowns: mission.notProven,
    duration: mission.duration,
  };
}

/** What the visitor's constraints put at risk, in the mission's own words. */
export function constraintNotes(answers: BuilderAnswers, mission: MissionWithPrice | null) {
  const notes: string[] = [];
  if (!mission) return notes;

  if (answers.constraints.includes("no-eng")) {
    notes.push(
      "You said there will be no engineer in-house after handover. Every mission here names a handover, and this one assumes someone on your side owns the release afterwards.",
    );
  }
  if (answers.constraints.includes("deadline")) {
    notes.push(
      `You named a hard deadline. The published shape of this work is: ${mission.duration} That is a shape, not a promise — a date is written only after a Check has read the repository.`,
    );
  }
  if (answers.constraints.includes("security-review")) {
    notes.push(
      "You named a coming security review. This mission prepares the evidence pack; it does not certify anything, and we do not claim a status we do not hold.",
    );
  }
  return notes;
}