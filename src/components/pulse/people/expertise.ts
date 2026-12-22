import type { Specialist } from "@/content/types";

/**
 * Expertise groups for the people directory.
 *
 * This is the one place the mapping lives. Every term below is a value that
 * already appears, verbatim, on at least one profile in
 * src/content/specialists.ts. The comment on each line names the source
 * field. A person belongs to a group when one of their own published values
 * is listed under it; nobody is placed by hand.
 */

type Field = "focus" | "stack" | "domains";

export type ExpertiseGroup = {
  id: string;
  label: string;
  terms: Record<Field, string[]>;
};

export const expertiseGroups: ExpertiseGroup[] = [
  {
    id: "ai",
    label: "AI & ML",
    terms: {
      // focus: najiullah (RAG, LLMs, evals, model ops), fizza (AI integrations)
      focus: ["RAG", "LLMs", "evals", "model ops", "AI integrations"],
      // stack: najiullah
      stack: ["RAG", "LLMs", "Evals", "TensorFlow"],
      // domains: najiullah (ai research), fizza (ai integrations)
      domains: ["ai research", "ai integrations"],
    },
  },
  {
    id: "architecture",
    label: "Architecture",
    terms: {
      // focus: aneeb, zaira, fizza, mehak
      focus: [
        "product architecture",
        "full-stack architecture",
        "system design",
        "architecture",
        "solution architecture",
        "specs",
      ],
      // stack: mehak
      stack: ["System Design"],
      // domains: zaira
      domains: ["full-stack architecture"],
    },
  },
  {
    id: "web",
    label: "Full-stack & frontend",
    terms: {
      // focus: fizza, aleena, moiz, zaira (full-stack, frontend)
      focus: [
        "full-stack",
        "full-stack architecture",
        "frontend",
        "UI/UX",
        "accessibility",
        "performance",
      ],
      stack: [],
      // domains: moiz, aleena
      domains: ["full-stack", "frontend", "frontend delivery", "interface design"],
    },
  },
  {
    id: "backend",
    label: "Backend & cloud",
    terms: {
      // focus: hamza (backend, APIs, databases, infrastructure), moiz (API design), hassan
      focus: [
        "backend",
        "APIs",
        "databases",
        "infrastructure",
        "API design",
        "CI/CD",
        "uptime",
        "AWS",
        "cloud infra",
      ],
      // stack: hassan (Kubernetes, Terraform)
      stack: ["Kubernetes", "Terraform"],
      // domains: hamza, moiz, hassan
      domains: ["backend", "infrastructure", "cloud infrastructure"],
    },
  },
  {
    id: "regulated",
    label: "Healthcare & compliance",
    terms: {
      // focus: aneeb (HIPAA production), mehak (compliance workflows)
      focus: ["HIPAA production", "compliance workflows"],
      stack: [],
      // domains: aneeb, zaira, fizza, mehak, najiullah, hassan, hamza (legal, risk)
      domains: ["healthcare", "verification", "compliance", "legal", "risk"],
    },
  },
  {
    id: "delivery",
    label: "Delivery & operations",
    terms: {
      // focus: aneeb (scoping, rescue), madiha
      focus: [
        "scoping",
        "rescue",
        "client delivery",
        "field work",
        "shipping",
        "operations",
        "hiring",
        "client success",
      ],
      // stack: madiha
      stack: ["Operations", "Client Relations"],
      // domains: aneeb (product rescue), madiha
      domains: ["product rescue", "operations", "people"],
    },
  },
];

function has(values: string[], terms: string[]) {
  const set = new Set(terms.map((t) => t.toLowerCase()));
  return values.some((value) => set.has(value.toLowerCase()));
}

/** The groups a person's own published focus, stack and domains place them in. */
export function expertiseOf(person: Specialist): string[] {
  return expertiseGroups
    .filter(
      (group) =>
        has(person.focus, group.terms.focus) ||
        has(person.stack, group.terms.stack) ||
        has(person.domains, group.terms.domains),
    )
    .map((group) => group.id);
}
