import type { SignalId } from "@/content/signals";
import type { Specialist } from "@/content/types";
import { ladder, type LadderRung } from "@/content/ladder";
import { specialists } from "@/content/specialists";

/**
 * Missions. The way a client buys: by the business problem, not the technology.
 *
 * Every mission is grounded in three things that already exist and are verified:
 *   - a lot on record (`proof`), so the claim has a case behind it;
 *   - engineers from the published bench (`engineers`), so a name is attached;
 *   - a rung on the published ladder (`ladderId`), so the price is the one
 *     price, from one source.
 *
 * Nothing here invents a client, an outcome, a certification or a price. Where
 * the record is silent, the mission says so in `notProven`.
 */

export type MissionCategory =
  | "AI engineering"
  | "Launch and stabilization"
  | "Production infrastructure"
  | "After launch";

export const missionCategories: MissionCategory[] = [
  "AI engineering",
  "Launch and stabilization",
  "Production infrastructure",
  "After launch",
];

export type Mission = {
  slug: string;
  name: string;
  category: MissionCategory;
  /** The business problem in one line. What the buyer recognises. */
  problem: string;
  /** The paragraph that follows the problem. */
  dek: string;
  /** The repeatable symptoms this mission closes. */
  signals: SignalId[];
  /** What lands in your repository. */
  deliverables: string[];
  /** What we need from you before we start. */
  prerequisites: string[];
  /** What we will not do, and what is out of scope. */
  boundaries: string[];
  /** How you know it worked. Written before the work, not after. */
  acceptance: string[];
  /** Named people, from the published bench. */
  engineers: { id: string; why: string }[];
  /** Lots on record that share this condition. */
  proof: string[];
  /** The rung that buys this. Prices come from the ladder, never here. */
  ladderId: LadderRung["id"];
  /** How long it usually takes. A shape, not a promise. */
  duration: string;
  /** What we could not prove from the record. */
  notProven: string;
  /** The honest reason not to buy. */
  wrongFit: string;
};

export const missions: Mission[] = [
  {
    slug: "ship-the-last-twenty",
    name: "Ship the last twenty percent",
    category: "Launch and stabilization",
    problem: "It looks finished. It will not ship.",
    dek: "The build is done and the release is not. Staging works, production has never seen it, and shipping means a checklist somebody holds in their head. This mission is the gap between a demo and a deploy you can repeat.",
    signals: [
      "staging-only",
      "no-deploy-path",
      "manual-release",
      "no-rollback",
    ],
    deliverables: [
      "A deploy path that runs without a human carrying state between environments.",
      "A rollback you can trigger yourself, tested before it is needed.",
      "A named release owner and a written definition of done.",
      "The last twenty percent of the build, taken to production.",
    ],
    prerequisites: [
      "A repository we can read, with the history intact.",
      "One person on your side who can say yes to scope in writing.",
      "Access to the production environment, or the authority to grant it.",
    ],
    boundaries: [
      "We do not rebuild a product that is sound and merely undeployed.",
      "We do not take on a scope that has not been written down and priced.",
      "We do not ship a feature that has no owner on your side after handover.",
    ],
    acceptance: [
      "You trigger a production deploy yourself, from your own machine.",
      "You trigger the rollback, and the system returns to the previous state.",
      "A named person on your team can release without us present.",
    ],
    engineers: [
      { id: "aneeb", why: "Takes the build to production and stays for the release." },
      { id: "fizza", why: "Took an AI product to production from an unfinished state." },
    ],
    proof: ["wearmeout", "sully"],
    ladderId: "close",
    duration: "Four to twelve weeks, fixed scope agreed in writing first.",
    notProven:
      "The published projects show that the releases happened. They do not publish how often the team shipped before or after.",
    wrongFit:
      "If nothing is built yet, this is the wrong mission. Start at the Session.",
  },
  {
    slug: "hold-production",
    name: "Hold production",
    category: "Production infrastructure",
    problem: "The same fire every week.",
    dek: "Nothing is catastrophically broken. It is quietly fragile: environments have drifted, nothing watches the system run, and the person who understands the release is the person who has to be awake. This mission makes production boring.",
    signals: [
      "no-observability",
      "env-drift",
      "no-release-owner",
      "third-party-sprawl",
    ],
    deliverables: [
      "Environment parity: staging built the same way production is.",
      "A watch on the paths that matter, with an alert that reaches a person.",
      "An incident runbook your team can follow at 2am.",
      "A release owner and a deploy discipline that survives a bad week.",
    ],
    prerequisites: [
      "Read access to the production environment and its logs.",
      "The current on-call arrangement, however informal.",
      "Permission to change the deploy path, not just observe it.",
    ],
    boundaries: [
      "We do not migrate a platform that is not on fire to prove a point.",
      "We do not sell a monitoring subscription. The dashboards are yours.",
      "We do not take responsibility for a system we have not read.",
    ],
    acceptance: [
      "A real incident is caught by the watch, not by a customer.",
      "A new environment builds from the same definition as production.",
      "Your team runs one incident using the runbook without us.",
    ],
    engineers: [
      { id: "hassan", why: "Owns the compliance-grade infrastructure on the DeepIDV record." },
      { id: "mazar", why: "Reads the system the way a QA engineer reads it, before it breaks." },
    ],
    proof: ["deepidv", "evidero"],
    ladderId: "check",
    duration: "Five business days to a written verdict, then the repair as a priced scope.",
    notProven:
      "We do not publish uptime before and after on these engagements.",
    wrongFit:
      "If the system is already stable and watched, buy the Capability Audit instead.",
  },
  {
    slug: "model-in-the-product",
    name: "A model in the product",
    category: "AI engineering",
    problem: "The intelligence lives in a notebook.",
    dek: "The model works when someone runs it by hand. It does not exist for your users, because it has no contract, no latency budget and no fallback. This mission puts it where the product can reach it.",
    signals: [
      "notebook-only",
      "latency-unbounded",
      "api-contract-drift",
    ],
    deliverables: [
      "The model behind a real interface, with a contract the product can depend on.",
      "A latency budget that is met, or a stated reason it cannot be.",
      "A fallback for when the model is slow or wrong.",
      "A path from a notebook cell to a deployed service.",
    ],
    prerequisites: [
      "A model or approach that has shown something on your data.",
      "A product surface where it will actually be used.",
      "A named person who can say what a wrong answer costs.",
    ],
    boundaries: [
      "We do not train a model from scratch as a first mission.",
      "We do not wrap a model around a problem that does not need one.",
      "We do not promise an accuracy figure we have not measured.",
    ],
    acceptance: [
      "The model answers through the product, not through a script.",
      "The latency budget is measured and written down.",
      "With the model switched off, the product still works.",
    ],
    engineers: [
      { id: "najiullah", why: "AI and ML on the published record." },
      { id: "mehak", why: "Architects the interface around the model, not the reverse." },
    ],
    proof: ["clearance", "wearmeout"],
    ladderId: "slice",
    duration: "Two weeks for the first slice; the rest is a priced scope.",
    notProven:
      "The published lots do not state model accuracy, and neither do we.",
    wrongFit:
      "If the model is still an open research question, this is a Session, not a Slice.",
  },
  {
    slug: "prove-the-model",
    name: "Prove the model is not guessing",
    category: "AI engineering",
    problem: "Nobody can tell when it is wrong.",
    dek: "The model is in the product and there is no eval, no guardrail and nothing underneath it. That is not a model you can ship; it is a model you can apologise for. This mission makes the model's failure visible before a customer sees it.",
    signals: [
      "no-evals",
      "hallucination-unguarded",
      "no-fallback",
    ],
    deliverables: [
      "An eval set drawn from your real cases, with a pass line agreed in writing.",
      "A guardrail that catches the failure modes that matter to you.",
      "A fallback that keeps the product honest when the model is not.",
      "A written verdict on what the model is fit for, and what it is not.",
    ],
    prerequisites: [
      "Real cases the model must handle, including the ones it gets wrong.",
      "A definition of a wrong answer that your team agrees on.",
      "The authority to remove the model from the product if it fails.",
    ],
    boundaries: [
      "We do not tune a model to a demo set and call it verified.",
      "We do not guarantee an outcome a model cannot guarantee.",
      "We do not hide a failing eval. It ships in the report.",
    ],
    acceptance: [
      "The eval runs on demand and the score is written down.",
      "A known failure case is caught by the guardrail, on demand.",
      "You can state what the model is not fit for, in one sentence.",
    ],
    engineers: [
      { id: "najiullah", why: "Builds the eval and the guardrail on the same record." },
      { id: "mazar", why: "Treats the model as a system under test, not a black box." },
    ],
    proof: ["clearance", "deepidv"],
    ladderId: "check",
    duration: "Five business days to a verdict; the repair is a priced scope.",
    notProven:
      "The published lots do not publish eval scores, so neither do we.",
    wrongFit:
      "If there is no model in the product yet, build one first.",
  },
  {
    slug: "compliance-grade",
    name: "Compliance-grade foundations",
    category: "Production infrastructure",
    problem: "The foundations were never written down.",
    dek: "Auth is wired once and understood by nobody. The migration cannot be re-run. The API contract has drifted. Every one of these is fine until the day a client's security review asks, and then it is the whole conversation.",
    signals: [
      "auth-undocumented",
      "api-contract-drift",
      "migration-not-idempotent",
    ],
    deliverables: [
      "Auth and authorisation documented, owned and testable.",
      "Migrations that can be re-run and rolled back.",
      "An API contract that is written down and enforced.",
      "The evidence pack a security review actually asks for.",
    ],
    prerequisites: [
      "Read access to the repository, the infrastructure and the history.",
      "The compliance standard you are being held to, in writing.",
      "A named owner on your side for the decisions.",
    ],
    boundaries: [
      "We do not certify anything. We prepare the evidence for the body that does.",
      "We do not rewrite a sound system for the sake of a document.",
      "We do not claim a compliance status we do not hold.",
    ],
    acceptance: [
      "A migration re-runs cleanly on a fresh environment.",
      "An access-control path is covered by a test that fails when it should.",
      "The evidence pack exists and your reviewer can read it.",
    ],
    engineers: [
      { id: "mehak", why: "Owned the compliance-grade infrastructure on the DeepIDV record." },
      { id: "hassan", why: "Builds and holds the infrastructure underneath it." },
    ],
    proof: ["deepidv"],
    ladderId: "close",
    duration: "Six to ten weeks, fixed scope agreed in writing first.",
    notProven:
      "The DeepIDV record does not publish the auditor's findings or the certificate.",
    wrongFit:
      "If you need a certificate, not foundations, this mission is the wrong shape.",
  },
  {
    slug: "keep-the-capability",
    name: "Keep the capability",
    category: "After launch",
    problem: "One person knows the whole picture.",
    dek: "The system ships and then the person who understands it is the only person who can change it. This mission transfers the capability to your team, on your repository, and is designed to end.",
    signals: [
      "single-point-knowledge",
      "dev-departed",
      "no-release-owner",
    ],
    deliverables: [
      "Weekly sessions on your repository, not a curriculum.",
      "A review of the code your team actually writes.",
      "A quarterly, written audit against the criteria we admit people on.",
      "A recorded trail that survives the person.",
    ],
    prerequisites: [
      "A codebase we have read, or a Check first.",
      "An hour a week protected on your side.",
      "Up to three people who will actually attend.",
    ],
    boundaries: [
      "We do not build a dependency. Cancel any month.",
      "We do not teach a codebase we have not read.",
      "We do not run a course. It is capability transfer.",
    ],
    acceptance: [
      "Your team ships a change without us in the room.",
      "The quarterly audit says what changed, in writing.",
      "You stop needing it, and say so.",
    ],
    engineers: [{ id: "hassan", why: "Holds the Second Chair record and the audit criteria." }],
    proof: [],
    ladderId: "standing",
    duration: "Monthly, cancellable. The audit is buyable on its own.",
    notProven:
      "No client has bought Second Chair yet. There is no proof on this mission.",
    wrongFit:
      "If you cannot protect an hour a week, do not buy the month.",
  },
];

export type MissionWithPrice = Mission & {
  ladder: LadderRung;
  people: Specialist[];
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

/** Missions joined to their price rung and their named people. */
export function missionWithPrice(slug: string): MissionWithPrice | null {
  const mission = missions.find((item) => item.slug === slug);
  if (!mission) return null;
  return {
    ...mission,
    ladder: rung(mission.ladderId),
    people: mission.engineers.map((entry) => person(entry.id)),
  };
}

export function allMissionsWithPrice(): MissionWithPrice[] {
  return missions.map((mission) => ({
    ...mission,
    ladder: rung(mission.ladderId),
    people: mission.engineers.map((entry) => person(entry.id)),
  }));
}

export function missionBySlug(slug: string): Mission | null {
  return missions.find((item) => item.slug === slug) ?? null;
}

export function missionsByCategory(
  category: MissionCategory | "all",
): Mission[] {
  if (category === "all") return missions;
  return missions.filter((mission) => mission.category === category);
}

/** The mission slugs that close a given symptom. */
export function missionsForSignal(signal: SignalId): Mission[] {
  return missions.filter((mission) => mission.signals.includes(signal));
}