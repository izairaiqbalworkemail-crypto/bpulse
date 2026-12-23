import { ladder, type LadderRung } from "./ladder";
import { projectsForCapability } from "./projects";

type Practice = {
  id: string;
  need: string;
  involves: string;
  people: string[];
  practice: string[];
  ladderId: LadderRung["id"];
  mission: string;
  question: string;
  handover: string;
  focus: string;
};
export type Capability = Practice & {
  href: string;
  technologies: string[];
  evidence: { slug: string; note: string }[];
};
const practices: Practice[] = [
  {
    id: "ai",
    need: "Applied AI",
    involves:
      "Turn a search, recommendation or generation task into a product feature that people can inspect, correct and use.",
    people: ["aneeb", "najiullah", "aleena"],
    practice: ["Retrieval", "Evaluation", "Model fallback"],
    ladderId: "slice",
    mission: "model-in-the-product",
    question: "What should happen when the model gets it wrong?",
    handover:
      "A working feature, examples of good and bad outputs, and a fallback that a product owner can try.",
    focus: "myusta",
  },
  {
    id: "agents",
    need: "Agentic systems",
    involves:
      "Give each agent a narrow job and keep the decision to act with the person responsible for it.",
    people: ["aneeb", "aleena"],
    practice: ["Tool use", "Context design", "Human approval"],
    ladderId: "session",
    mission: "prove-the-model",
    question: "Which actions should always wait for a person?",
    handover:
      "A workflow map identifying each tool, the data it can read and the point at which an operator takes over.",
    focus: "editorial-agents",
  },
  {
    id: "saas",
    need: "SaaS platforms",
    involves:
      "Plan the boundaries between customers, roles and data before a new workflow touches a production account.",
    people: ["zaira", "fizza", "moiz"],
    practice: ["Tenant isolation", "Permissions", "Admin tools"],
    ladderId: "check",
    mission: "compliance-grade",
    question: "What can one organisation see about another?",
    handover:
      "A permissions matrix, a review of the queries behind the interface and a prioritised plan to close access gaps.",
    focus: "tenant-isolation",
  },
  {
    id: "web",
    need: "Web applications",
    involves:
      "Build interfaces that connect business rules to the way customers actually browse, choose and pay.",
    people: ["moiz", "zaira", "aleena", "fizza"],
    practice: ["Design systems", "Frontend architecture", "Checkout"],
    ladderId: "slice",
    mission: "ship-the-last-twenty",
    question: "Which journey would a customer miss first?",
    handover:
      "A working path through the interface and API with its loading, empty and failure states.",
    focus: "fullscript",
  },
  {
    id: "mobile",
    need: "Mobile engineering",
    involves:
      "Design for a shared codebase and the places where iOS and Android behave differently, from navigation to device sensors.",
    people: ["aleena", "aneeb"],
    practice: ["Cross-platform UI", "Native integration", "Device testing"],
    ladderId: "slice",
    mission: "ship-the-last-twenty",
    question: "Where does the phone change the experience?",
    handover:
      "A testable mobile journey, device requirements and a record of the platform differences that affect release.",
    focus: "dubizzle-motors",
  },
  {
    id: "cloud",
    need: "Cloud infrastructure",
    involves:
      "Choose a home for web services, background jobs and data based on how each part runs and recovers.",
    people: ["hassan", "kamran", "moiz"],
    practice: ["Workload design", "Infrastructure as code", "Cloud migration"],
    ladderId: "session",
    mission: "hold-production",
    question: "What has to keep running during a release?",
    handover:
      "A service map, a migration sequence and a recovery plan for the workloads that cannot stop.",
    focus: "background-workers",
  },
  {
    id: "devops",
    need: "DevOps & reliability",
    involves:
      "Make release repeatable and give the people running the service a way to detect and reverse a bad release.",
    people: ["hassan", "kamran", "moiz"],
    practice: ["CI/CD", "Regression tests", "Observability"],
    ladderId: "check",
    mission: "hold-production",
    question: "Can a second engineer roll back the last release?",
    handover:
      "A review of the release path, its missing checks and a recovery procedure the team can rehearse.",
    focus: "background-workers",
  },
  {
    id: "security",
    need: "Application security",
    involves:
      "Follow access from sign-in to the individual record and test what happens when a session or permission changes.",
    people: ["hamza", "zaira", "mehak"],
    practice: ["Authentication", "Access control", "Threat modelling"],
    ladderId: "check",
    mission: "compliance-grade",
    question: "What can an expired session still reach?",
    handover:
      "A prioritised list of access risks, reproducible checks and proposed fixes for the application team.",
    focus: "sign-in",
  },
  {
    id: "seo",
    need: "Technical SEO",
    involves:
      "Connect the content model, page templates and analytics so editors can publish pages that search engines can find.",
    people: ["madiha", "moiz"],
    practice: ["Structured data", "Indexing", "Conversion tracking"],
    ladderId: "session",
    mission: "ship-the-last-twenty",
    question: "What changes when an editor publishes a page?",
    handover:
      "A template review covering crawl paths, metadata, structured data and the events that measure an enquiry.",
    focus: "sba504",
  },
  {
    id: "integrations",
    need: "APIs & integrations",
    involves:
      "Translate vendor-specific events into consistent product behaviour across payments, commerce and operational systems.",
    people: ["zaira", "hamza", "moiz"],
    practice: ["API contracts", "Event processing", "Data synchronisation"],
    ladderId: "slice",
    mission: "ship-the-last-twenty",
    question: "What happens when events arrive out of order?",
    handover:
      "One connected workflow with a defined contract and test cases for delayed, missing or repeated events.",
    focus: "olx-mall",
  },
  {
    id: "architecture",
    need: "Product architecture",
    involves:
      "Map relationships, data ownership and release risks before choosing the implementation sequence.",
    people: ["aneeb", "fizza", "mehak"],
    practice: ["Data modelling", "System design", "Discovery"],
    ladderId: "session",
    mission: "compliance-grade",
    question: "Which decision would be hardest to change later?",
    handover:
      "A written scope, a map of the major dependencies and the first assumption to test before committing to a build.",
    focus: "knowledge-architecture",
  },
];
export const capabilities: Capability[] = practices.map((item) => {
  const related = projectsForCapability(item.id).sort(
    (a, b) => Number(b.id === item.focus) - Number(a.id === item.focus)
  );
  return {
    ...item,
    href: `/missions/${item.id}`,
    technologies: [...new Set(related.flatMap((p) => p.technologies))],
    evidence: related.map((p) => ({ slug: p.id, note: p.scope })),
  };
});
export function findCapability(id: string) {
  return capabilities.find((c) => c.id === id);
}
export function getCapability(id: string) {
  const cap = findCapability(id);
  if (!cap) throw new Error(`Unknown capability: ${id}`);
  return cap;
}
export function offerForCapability(id: string) {
  const { ladderId } = getCapability(id);
  return ladder.find((o) => o.id === ladderId)!;
}
export const capabilitiesForOffer = (id: LadderRung["id"]) =>
  capabilities.filter((c) => c.ladderId === id);
export const capabilitiesForPerson = (id: string) =>
  capabilities.filter((c) => c.people.includes(id));

/** The original buyer-facing groups in the interactive explorer. */
export const needs = [
  {
    id: "new-product",
    need: "Build a new product",
    involves:
      "From a first working slice in production to a launched web or mobile product, with the architecture written down before the code.",
    practice: [
      "Product architecture",
      "Next.js and React",
      "React Native",
      "Node and PostgreSQL",
    ],
    people: ["aneeb", "zaira", "moiz"],
    examples: [
      "dubizzle-motors",
      "olx-mall",
      "sully",
      "relay",
      "breakthrough-pulse",
    ],
    capability: "saas",
    ladderId: "slice",
    href: "/first-slice",
  },
  {
    id: "ai",
    need: "Put AI into production",
    involves:
      "Retrieval, evaluation and agent workflows that hold up on real data, with a fallback for when the model is wrong.",
    practice: [
      "RAG and retrieval",
      "Evals",
      "Agent workflows",
      "Python and FastAPI",
    ],
    people: ["najiullah", "mehak", "fizza", "aneeb"],
    examples: ["myusta", "clearance", "wearmeout"],
    capability: "ai",
    ladderId: "slice",
    href: "/missions/model-in-the-product",
  },
  {
    id: "existing",
    need: "Finish or extend existing software",
    involves:
      "We read the repository first, tell you in writing what we found, then take the build the rest of the way to production.",
    practice: [
      "Codebase review",
      "Release hardening",
      "Frontend and API work",
      "Handover notes",
    ],
    people: ["fizza", "aleena", "moiz"],
    examples: ["wearmeout", "mythos-archive", "fullscript", "dubizzle-motors"],
    capability: "web",
    ladderId: "check",
    href: "/missions/ship-the-last-twenty",
  },
  {
    id: "systems",
    need: "Untangle a hard technical problem",
    involves:
      "Compliance paths, third-party integrations and systems that have grown past their design, specified properly and then rebuilt in place.",
    practice: [
      "Solution architecture",
      "Integration design",
      "Access control",
      "Data modelling",
    ],
    people: ["mehak", "zaira", "hamza"],
    examples: ["deepidv", "olx-mall", "sully"],
    capability: "integrations",
    ladderId: "session",
    href: "/missions/compliance-grade",
  },
  {
    id: "run",
    need: "Keep it running after launch",
    involves:
      "Pipelines, infrastructure, monitoring and regression testing, owned by named people for as long as you need them.",
    practice: [
      "CI/CD",
      "AWS and Kubernetes",
      "Monitoring",
      "QA and regression",
    ],
    people: ["hassan", "kamran", "moiz", "madiha"],
    examples: ["fullscript", "nexacare", "sba504", "evidero", "minio"],
    capability: "devops",
    ladderId: "standing",
    href: "/second-chair",
  },
];
