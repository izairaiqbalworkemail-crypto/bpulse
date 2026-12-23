import type { Specialist } from "@/content/types";

/** Directory filters, matched against current profile terms. */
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
      focus: [
        "RAG",
        "LLMs",
        "evals",
        "model ops",
        "AI integrations",
        "Agentic systems",
        "Applied AI",
        "Model evaluation",
      ],
      stack: ["RAG", "LLMs", "Evals", "TensorFlow"],
      domains: ["ai research", "ai integrations"],
    },
  },
  {
    id: "architecture",
    label: "Architecture",
    terms: {
      focus: [
        "product architecture",
        "full-stack architecture",
        "system design",
        "architecture",
        "solution architecture",
        "specs",
      ],
      stack: ["System Design"],
      domains: ["full-stack architecture"],
    },
  },
  {
    id: "web",
    label: "Web & mobile",
    terms: {
      focus: [
        "full-stack",
        "full-stack architecture",
        "frontend",
        "UI/UX",
        "accessibility",
        "performance",
      ],
      stack: ["React", "Next.js", "React Native"],
      domains: [
        "full-stack",
        "frontend",
        "frontend delivery",
        "interface design",
      ],
    },
  },
  {
    id: "backend",
    label: "Backend & cloud",
    terms: {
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
      stack: ["Kubernetes", "Terraform"],
      domains: ["backend", "infrastructure", "cloud infrastructure"],
    },
  },
  {
    id: "regulated",
    label: "Health & compliance",
    terms: {
      focus: ["HIPAA production", "compliance workflows"],
      stack: [],
      domains: ["healthcare", "verification", "compliance", "legal", "risk"],
    },
  },
  {
    id: "growth",
    label: "SEO & growth",
    terms: {
      focus: ["Technical SEO", "Analytics"],
      stack: ["SEO"],
      domains: ["Digital marketing"],
    },
  },
  {
    id: "delivery",
    label: "Delivery",
    terms: {
      focus: [
        "scoping",
        "rescue",
        "client delivery",
        "CI/CD",
        "Infrastructure",
        "field work",
        "shipping",
        "operations",
        "hiring",
        "client success",
      ],
      stack: ["Operations", "Client Relations"],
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
        has(person.domains, group.terms.domains)
    )
    .map((group) => group.id);
}
