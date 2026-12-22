import { ladder } from "./ladder";

/**
 * Capabilities, organised by what a client needs rather than by technology.
 *
 * Every row points at things that already exist and are published elsewhere on
 * the site: people from the team roster, products from the work index, and a
 * price from the one published ladder. No row asserts a result of its own.
 */

export type Capability = {
  id: string;
  /** The need, in the client's words. */
  need: string;
  /** What the work involves, in one plain sentence. */
  involves: string;
  /** The engineering it draws on. */
  practice: string[];
  /** People from the published roster. */
  people: string[];
  /** Products from the work index that show it. */
  evidence: { slug: string; note: string }[];
  /** Where it usually starts on the published ladder. */
  ladderId: (typeof ladder)[number]["id"];
  /** The page that goes deeper. */
  href: string;
};

export const capabilities: Capability[] = [
  {
    id: "new-product",
    need: "Build a new product",
    involves:
      "From a first working slice in production to a launched web or mobile product, with the architecture written down before the code.",
    practice: ["Product architecture", "Next.js and React", "React Native", "Node and PostgreSQL"],
    people: ["aneeb", "zaira", "moiz"],
    evidence: [{ slug: "myusta", note: "Two-sided marketplace, live on iOS and Android" }],
    ladderId: "slice",
    href: "/first-slice",
  },
  {
    id: "ai",
    need: "Put AI into production",
    involves:
      "Retrieval, evaluation and agent workflows that hold up on real data, with a fallback for when the model is wrong.",
    practice: ["RAG and retrieval", "Evals", "Agent workflows", "Python and FastAPI"],
    people: ["najiullah", "mehak", "fizza"],
    evidence: [
      { slug: "sully", note: "RAG and eval layers behind hospital AI agents" },
      { slug: "deepidv", note: "Agentic compliance and fraud workflows" },
    ],
    ladderId: "slice",
    href: "/missions/model-in-the-product",
  },
  {
    id: "existing",
    need: "Finish or extend existing software",
    involves:
      "We read the repository first, tell you in writing what we found, then take the build the rest of the way to production.",
    practice: ["Codebase review", "Release hardening", "Frontend and API work", "Handover notes"],
    people: ["fizza", "suhaib", "abdullah"],
    evidence: [
      { slug: "wearmeout", note: "React and Firebase product taken to production" },
      { slug: "mythos-archive", note: "Architecture sprint through to a launched experience" },
    ],
    ladderId: "check",
    href: "/missions/ship-the-last-twenty",
  },
  {
    id: "systems",
    need: "Untangle a hard technical problem",
    involves:
      "Compliance paths, third-party integrations and systems that have grown past their design, specified properly and then rebuilt in place.",
    practice: ["Solution architecture", "Integration design", "Access control", "Data modelling"],
    people: ["mehak", "zaira", "hamza"],
    evidence: [
      { slug: "deepidv", note: "Modular verification flows across KYC, liveness and fraud" },
      { slug: "sully", note: "Role-based access for a HIPAA-constrained product" },
    ],
    ladderId: "session",
    href: "/missions/compliance-grade",
  },
  {
    id: "run",
    need: "Keep it running after launch",
    involves:
      "Pipelines, infrastructure, monitoring and regression testing, owned by named people for as long as you need them.",
    practice: ["CI/CD", "AWS and Kubernetes", "Monitoring", "QA and regression"],
    people: ["hassan", "mazar", "madiha"],
    evidence: [{ slug: "deepidv", note: "Infrastructure and monitoring behind the verification checks" }],
    ladderId: "standing",
    href: "/second-chair",
  },
];
