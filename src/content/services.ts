/**
 * The plain-language services hub.
 *
 * The rest of the site is organised by discipline (`/missions`) and by the
 * business problem (`/missions/{problem-slug}`). This module is the third
 * view, and the one a first-time buyer arrives on: what the studio builds, in
 * the words a buyer uses.
 *
 * Every line is grounded in a published capability, mission, ladder rung or
 * project record. Nothing here names a client, an outcome, a certification or
 * a price that is not already published elsewhere. Prices come from the
 * ladder; durations are shapes, not promises.
 */
import { missions } from "./missions";
import { ladder, type LadderRung } from "./ladder";
import { projects } from "./projects";

export type ServiceLine = {
  id: string;
  /** The buyer's words for it. */
  name: string;
  /** One line under the name. */
  summary: string;
  /** What the work involves, in the studio's voice. */
  involves: string;
  /** What is inside the scope. */
  includes: string[];
  /** The honest boundary. */
  notIncluded: string;
  /** Published capability pages that carry the detail. */
  capabilityIds: string[];
  /** Published problem-led pages that carry the detail. */
  missionSlugs: string[];
  /** Project records that share the pattern. */
  evidence: string[];
  /** The rung the work starts on. */
  startsAt: LadderRung["id"];
  /** A shape, not a promise. */
  typical: string;
};

const mission = (slug: string) => {
  const found = missions.find((m) => m.slug === slug);
  if (!found) throw new Error(`Unknown mission in services.ts: ${slug}`);
  return found;
};

const project = (id: string) => {
  const found = projects.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown project in services.ts: ${id}`);
  return found;
};

export const serviceLines: ServiceLine[] = [
  {
    id: "ai-applications",
    name: "AI application development",
    summary:
      "Features that use a model where a model is the right tool, with an evaluation and a fallback written before the interface.",
    involves:
      "Applied AI is a product feature, not a demo. The work is deciding what the model must do, grounding it in your data, testing it against real inputs, and deciding what happens when it is wrong.",
    includes: [
      "A written definition of the one job the model must do",
      "Retrieval over your documents, tested separately from the answer",
      "An evaluation set of real inputs with expected answers",
      "A fallback path for the cases the model cannot handle",
      "The feature in production, with logging you are allowed to keep",
    ],
    notIncluded:
      "We do not sell a chatbot as an AI strategy, and we do not build a model. We build the product around a model someone else trained.",
    capabilityIds: ["ai", "agents"],
    missionSlugs: ["model-in-the-product", "prove-the-model"],
    evidence: ["myusta", "editorial-agents", "visual-discovery"],
    startsAt: "slice",
    typical: "A first working feature in two weeks; a grounded workflow in one to three months.",
  },
  {
    id: "ai-automation",
    name: "AI workflow automation",
    summary:
      "Agents with narrow jobs, tools they are allowed to use, and a person at every decision that should not be automatic.",
    involves:
      "Automation fails when an agent is given a wide job and no operator. The work is mapping the workflow, giving each step a narrow job, and deciding which actions always wait for a person.",
    includes: [
      "A workflow map: each step, the data it reads, the tool it calls",
      "A narrow job description for every agent",
      "Human approval at every irreversible action",
      "Retries, idempotency and a dead-letter path for failed steps",
      "The run log an operator needs to intervene",
    ],
    notIncluded:
      "We do not connect an agent to a production system without a written list of what it may change. We do not automate a decision nobody can explain.",
    capabilityIds: ["agents", "integrations"],
    missionSlugs: ["prove-the-model", "ship-the-last-twenty"],
    evidence: ["editorial-agents", "review-integration", "background-workers"],
    startsAt: "session",
    typical: "A workflow map in a session; a running automation in four to ten weeks.",
  },
  {
    id: "web-applications",
    name: "Custom web application development",
    summary:
      "Web applications where the business rules, the interface and the release path are built together.",
    involves:
      "A web application is a set of journeys, not a set of pages. The work is the path a customer takes, the states it passes through, and the backend rules that make it true.",
    includes: [
      "The core journey, with loading, empty, failure and permission states",
      "A data model that matches how the business actually owns its records",
      "Authentication and per-record access control",
      "A release path that a second engineer can run and reverse",
      "Tests over the rules that would be expensive to get wrong",
    ],
    notIncluded:
      "We do not do brand identity or marketing design. We build the product interface and say so when the project needs a designer.",
    capabilityIds: ["web", "architecture"],
    missionSlugs: ["ship-the-last-twenty", "compliance-grade"],
    evidence: ["fullscript", "sba504", "magaloop"],
    startsAt: "slice",
    typical: "A first release in two weeks; a full product in two to six months.",
  },
  {
    id: "mobile-applications",
    name: "Mobile application development",
    summary:
      "iOS and Android from one codebase, with the platform differences designed for rather than discovered in the last week.",
    involves:
      "Cross-platform means one codebase and two sets of behaviour. The work is deciding where the platforms differ, testing on real devices, and keeping the release path honest.",
    includes: [
      "A shared UI layer and a written list of platform-specific behaviour",
      "Navigation, session handling and offline states",
      "Device requirements and the sensors or permissions the product needs",
      "A store release path with the signing and review steps written down",
      "A testable journey on a real device before the release candidate",
    ],
    notIncluded:
      "We do not promise a single codebase for every product. Where the platform work is the product, we say native is the honest answer.",
    capabilityIds: ["mobile"],
    missionSlugs: ["ship-the-last-twenty"],
    evidence: ["dubizzle-motors", "indoor-navigation", "noti"],
    startsAt: "slice",
    typical: "A testable journey in two weeks; a store release in six to twelve weeks.",
  },
  {
    id: "saas-platforms",
    name: "SaaS and product platforms",
    summary:
      "Multi-tenant products where one customer must never see another customer's data, and the billing and admin paths work.",
    involves:
      "A SaaS product is a permissions model before it is a feature list. The work is the boundaries between customers, roles and records, then the workflows that cross them.",
    includes: [
      "A permissions matrix, reviewed against the queries behind the interface",
      "Tenant isolation with tests that prove a cross-tenant read fails",
      "Billing, seats and plan limits wired to the same rules",
      "Admin tooling that an operator can use without a database console",
      "The background jobs, queues and recovery path the product depends on",
    ],
    notIncluded:
      "We do not build a payments system from scratch. We wire a proven provider into the rules the product needs.",
    capabilityIds: ["saas", "cloud", "devops", "integrations"],
    missionSlugs: ["compliance-grade", "hold-production"],
    evidence: ["tenant-isolation", "olx-mall", "wearmeout"],
    startsAt: "check",
    typical: "A permissions review in five days; a platform in three to nine months.",
  },
  {
    id: "mvp-first-release",
    name: "MVP and first-release development",
    summary:
      "One workflow that works, in production, at a fixed price, so you can show it to someone and learn before you spend more.",
    involves:
      "The cheapest honest first release is one feature that works, not ten that half work. The work is cutting the scope until the one hypothesis is testable, then shipping it.",
    includes: [
      "One workflow, end to end, in production",
      "A written scope with an explicit out-of-scope list",
      "Accounts and access, only as far as the workflow needs them",
      "A two-week fixed price with the deliverables named",
      "A written list of what to build next, ordered by what the release proves",
    ],
    notIncluded:
      "A first release is a beginning, not a finish. It is not a full product, and we do not present it as one.",
    capabilityIds: ["architecture", "web"],
    missionSlugs: ["ship-the-last-twenty"],
    evidence: ["wearmeout", "third-app", "minio"],
    startsAt: "slice",
    typical: "Two weeks for one working feature, at a fixed price.",
  },
  {
    id: "rescue-audit",
    name: "Software rescue, audits and modernization",
    summary:
      "A read of a codebase that will not ship, a written verdict, and a priced repair or rebuild.",
    involves:
      "A stalled project usually has a scope, ownership or handover problem before it has a technology problem. The work is reading the repository, saying which one it is, and pricing the honest fix.",
    includes: [
      "A read of the repository, the deploy path and the access surface",
      "Findings ranked by what actually blocks the release",
      "A written verdict: keep, repair or rebuild, with what each would take",
      "A fixed quote for the repair, if you want it",
      "A list of what the audit could not determine",
    ],
    notIncluded:
      "We do not quote a repair for a codebase we have not read, and we do not recommend a rebuild because it is the larger invoice.",
    capabilityIds: ["architecture", "security", "devops"],
    missionSlugs: ["keep-the-capability", "ship-the-last-twenty"],
    evidence: ["deepidv", "sully", "sign-in"],
    startsAt: "check",
    typical: "A verdict in five business days; a repair scoped from the findings.",
  },
];

/** The capability pages this hub points at, in the order the hub shows them. */
export const serviceCapabilityIds = [
  ...new Set(serviceLines.flatMap((line) => line.capabilityIds)),
];

/** The rung a service line starts on, as a published ladder entry. */
export const serviceStart = (id: LadderRung["id"]) =>
  ladder.find((r) => r.id === id)!;

/** The mission page for a slug, for the hub's cross-links. */
export const serviceMission = mission;

/** The project record for a slug, for the hub's evidence links. */
export const serviceProject = project;

/** One plain object per service line, for the ItemList and the page. */
export const serviceItems = serviceLines.map((line) => ({
  id: line.id,
  name: line.name,
  summary: line.summary,
  href: `/services#${line.id}`,
  startsAt: serviceStart(line.startsAt),
}));