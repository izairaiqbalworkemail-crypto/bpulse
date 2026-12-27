import type { Specialist } from "./types";

export type ProfileFields = Pick<Specialist, "linkedin" | "github" | "startupulse" | "upwork">;

/** Approved public profiles shared by the page, portfolio guide and Person schema. */
export function socialLinks(person: ProfileFields) {
  return [
    { label: "LinkedIn", url: person.linkedin },
    { label: "GitHub", url: person.github },
    { label: "StartUPulse", url: person.startupulse },
    { label: "Upwork", url: person.upwork },
  ].filter((item): item is { label: string; url: string } =>
    Boolean(item.url?.startsWith("https://"))
  );
}

/**
 * The existing public profiles. A discipline describes expertise, never
 * current employment or bookability. Project credits come exclusively from
 * the public project register. Legacy matching fields are for routing only.
 */
export function affiliationOf(person: Pick<Specialist, "id">) {
  switch (person.id) {
    case "aneeb":
      return "Studio founder";
    case "fizza":
      return "Independent practice";
    case "mehak":
    case "najiullah":
      return "Past association";
    case "hassan":
      return "Proposed collaboration";
    case "kamran":
      return "Studio network";
    case "madiha":
      return "Pulse Growth";
    case "zaira":
      return "Studio network";
    default:
      return "Professional network";
  }
}

export function introductionFor(person: Pick<Specialist, "id">) {
  switch (affiliationOf(person)) {
    case "Independent practice":
      return "Fizza works independently. The studio can request an introduction. Any collaboration requires her agreement.";
    case "Past association":
      return "This is a historical profile. The studio can discuss similar work and confirm who is available.";
    default:
      return "The studio reviews your brief and confirms scope and availability before work begins.";
  }
}

export const specialists: Specialist[] = [
  {
    id: "aneeb",
    name: "Aneeb Iqbal",
    role: "Founder · Principal Engineer",
    funTitle: "",
    bio: "Aneeb leads product direction at Breakthrough Pulse. He designs AI systems around the decisions people need to make, from local language models to agents that prepare work for review.",
    years: "",
    record: [],
    photo: "/team/aneeb.jpg",
    photoStatus: "Photo",
    availability: "unconfirmed",
    writeAbout:
      "An AI workflow, the decision it supports and the point where a person needs to step in.",
    stack: [
      "TypeScript",
      "Next.js",
      "Node.js",
      "React",
      "React Native",
      "AWS",
      "PostgreSQL",
      "LLMs",
    ],
    focus: [
      "Agentic systems",
      "Product architecture",
      "Local language models",
      "Scoping",
    ],
    signalsAddressed: [
      "single-point-knowledge",
      "scope-unbounded",
      "stalled-long",
      "no-release-owner",
      "no-deploy-path",
      "manual-release",
    ],
    domains: [
      "Healthcare",
      "Marketplaces",
      "Identity verification",
      "Product strategy",
    ],
    philosophy: "Ship the smallest thing that proves the biggest risk wrong.",
    funFacts: [],
    linkedin: "https://www.linkedin.com/in/aneebiqbal",
    github: "https://github.com/aneebiqbal",
    startupulse: "https://joinstartupulse.com/founders/aneeb-iqbal",
  },
  {
    id: "zaira",
    name: "Zaira Iqbal",
    role: "SaaS & AI Full Stack Engineer",
    funTitle: "",
    bio: "Zaira connects customer-facing software with the systems people use behind the scenes. Her focus is on CRM integrations, frontend workflows and getting early SaaS products ready for real users.",
    years: "",
    record: [],
    photoStatus: "Photo pending",
    availability: "unconfirmed",
    writeAbout:
      "A customer journey that breaks when information moves between your product and your CRM.",
    stack: [
      "React",
      "Node.js",
      "TypeScript",
      "PostgreSQL",
      "AWS",
      "REST",
      "Supabase",
    ],
    focus: [
      "Workflow automation",
      "CRM integration",
      "Full-stack architecture",
      "MVP stabilization",
    ],
    signalsAddressed: [
      "env-drift",
      "no-observability",
      "legacy-coupling",
      "scope-unbounded",
    ],
    domains: ["Healthcare", "Verification", "Marketplaces", "SaaS"],
    philosophy: "Architecture is deciding what you refuse to build.",
    funFacts: [],
  },
  {
    id: "fizza",
    name: "Fizza Iqbal",
    role: "Independent AI Product Engineer & Software Architect",
    funTitle: "",
    bio: "Fizza runs an independent engineering practice. She designs SaaS products and integrates AI into existing Rails and React applications, with a focus on the work between a working prototype and a reliable release.",
    years: "",
    record: [],
    photo: "/team/fizza.jpg",
    photoStatus: "Photo",
    availability: "unconfirmed",
    writeAbout:
      "A Rails or React application, the feature you want to add and the constraints of the existing system.",
    stack: [
      "Next.js",
      "React",
      "Astro",
      "Node.js",
      "Ruby on Rails",
      "Firebase",
      "PostgreSQL",
      "Python",
      "TypeScript",
    ],
    focus: [
      "SaaS architecture",
      "AI integrations",
      "Rails modernization",
      "Technical SEO",
    ],
    signalsAddressed: [
      "staging-only",
      "no-deploy-path",
      "manual-release",
      "no-observability",
      "auth-undocumented",
      "third-party-sprawl",
      "api-contract-drift",
    ],
    domains: [
      "Healthcare",
      "AI integrations",
      "SEO",
      "Lead generation",
      "Marketplaces",
    ],
    philosophy: "The hard 20% is where the money hides.",
    funFacts: [],
  },
  {
    id: "mehak",
    name: "Mehak Seedat",
    role: "Solution Architect",
    funTitle: "",
    bio: "Mehak translates requirements into system designs. Her work centers on permissions, cloud security and the data that needs to move between services in a regulated workflow.",
    years: "",
    record: [],
    photoStatus: "Photo pending",
    availability: "unconfirmed",
    writeAbout:
      "The roles in a workflow, what each person can see and where the rules are unclear.",
    stack: ["React", "Node.js", "AWS", "PostgreSQL", "Stripe", "System Design"],
    focus: [
      "Solution architecture",
      "Compliance workflows",
      "Cloud security",
      "Specifications",
    ],
    signalsAddressed: [
      "auth-undocumented",
      "api-contract-drift",
      "legacy-coupling",
      "migration-not-idempotent",
      "third-party-sprawl",
      "scope-unbounded",
    ],
    domains: [
      "Verification",
      "Compliance",
      "Healthcare",
      "E-commerce",
      "Cloud security",
    ],
    philosophy: "Messy requirements are just systems that have not been drawn yet.",
    funFacts: [],
  },
  {
    id: "najiullah",
    name: "NajiUllah",
    role: "AI & Machine Learning",
    funTitle: "",
    bio: "NajiUllah works on how language models retrieve information and how teams measure the quality of their answers. His technical focus spans retrieval, evaluation and model operations.",
    years: "",
    record: [],
    photo: "/team/najiullah.webp",
    photoStatus: "Photo",
    availability: "unconfirmed",
    writeAbout:
      "A model that behaves differently on real inputs, with a redacted example of the answer you expected.",
    stack: ["Python", "RAG", "LLMs", "FastAPI", "Evals", "TensorFlow"],
    focus: ["Retrieval", "LLM evaluation", "Model operations"],
    signalsAddressed: [
      "notebook-only",
      "no-evals",
      "no-fallback",
      "latency-unbounded",
      "hallucination-unguarded",
    ],
    domains: ["Healthcare", "Verification", "AI research"],
    philosophy: "A model is a decision you can measure, not magic you trust.",
    funFacts: [],
    email: "najiullah@bpulse.dev",
  },
  {
    id: "hassan",
    name: "Hassan Saulat",
    role: "Cloud infrastructure & DevOps",
    funTitle: "",
    bio: "Hassan’s technical focus is the path from code to production. His areas of practice include AWS infrastructure, container orchestration and repeatable release pipelines.",
    years: "",
    record: [],
    photo: "/team/hassan.jpg",
    photoStatus: "Photo",
    availability: "unconfirmed",
    writeAbout:
      "How you release software today, who owns the pipeline and where you need a safer rollback.",
    stack: ["AWS", "Kubernetes", "Terraform", "CI/CD", "Docker"],
    focus: [
      "CI/CD",
      "Infrastructure as code",
      "Cloud operations",
      "Container orchestration",
    ],
    signalsAddressed: [
      "no-deploy-path",
      "staging-only",
      "manual-release",
      "no-rollback",
      "env-drift",
      "no-observability",
    ],
    domains: ["Cloud infrastructure", "Release engineering"],
    philosophy: "If a deploy is exciting, the pipeline is not done.",
    funFacts: [],
    email: "hassan@bpulse.dev",
  },
  {
    id: "kamran",
    name: "Kamran Virk",
    role: "Site Reliability Engineer",
    funTitle: "",
    bio: "Kamran works on the reliability of production systems: Kubernetes clusters, cloud infrastructure, and the observability that shows where a system actually breaks.",
    years: "",
    record: [],
    photoStatus: "Photo pending",
    availability: "unconfirmed",
    writeAbout:
      "A slow request, a queue that will not drain, or the point where you stopped trusting the telemetry.",
    stack: [
      "Kubernetes",
      "AWS",
      "Docker",
      "Prometheus",
      "Grafana",
      "PostgreSQL",
      "Redis",
      "Python",
      "TypeScript",
    ],
    focus: [
      "Site reliability",
      "Kubernetes",
      "Observability",
      "Cloud infrastructure",
      "AI platform reliability",
    ],
    signalsAddressed: [
      "no-observability",
      "no-deploy-path",
      "manual-release",
      "no-rollback",
      "env-drift",
      "latency-unbounded",
    ],
    domains: [
      "Cloud infrastructure",
      "Release engineering",
      "Merchant platforms",
      "AI platforms",
    ],
    philosophy:
      "Follow the bottleneck to the runtime it lives in, then codify the fix so it cannot happen twice.",
    funFacts: [],
    email: "contactkamran@bpulse.dev",
    linkedin: "https://www.linkedin.com/in/kamranv1rk",
  },
  {
    id: "aleena",
    name: "Aleena Saman",
    role: "Full Stack & AI Developer",
    funTitle: "",
    bio: "Aleena connects search and language models to web and mobile interfaces. Her work spans vector retrieval, API design and the application logic around authentication and payments.",
    years: "",
    record: [],
    photoStatus: "Photo pending",
    availability: "unconfirmed",
    writeAbout:
      "A feature that needs to retrieve information, generate a response and present it clearly to the user.",
    stack: [
      "React",
      "Next.js",
      "React Native",
      "Node.js",
      "Python",
      ".NET",
      "RAG",
      "LLMs",
      "Firebase",
      "Cloudflare",
    ],
    focus: [
      "Vector search",
      "AI agents",
      "Full-stack development",
      "Language models",
    ],
    signalsAddressed: [
      "notebook-only",
      "no-evals",
      "api-contract-drift",
      "auth-undocumented",
    ],
    domains: ["AI integrations", "Compliance", "SaaS"],
    philosophy: "A model is only useful once the product around it holds.",
    funFacts: [],
    linkedin: "https://www.linkedin.com/in/aleena-sanam",
  },
  {
    id: "moiz",
    name: "Moiz",
    role: "Full Stack Engineer",
    funTitle: "",
    bio: "Moiz works across React interfaces, Node.js services and PostgreSQL. His focus is keeping the behavior people see in the browser consistent with the data an API returns.",
    years: "",
    record: [],
    photo: "/team/moiz.webp",
    photoStatus: "Photo",
    availability: "unconfirmed",
    writeAbout: "A change to a screen, the API behind it or both.",
    stack: ["React", "Node.js", "TypeScript", "PostgreSQL", "Next.js"],
    focus: ["Frontend engineering", "API design", "Full-stack development"],
    signalsAddressed: ["no-deploy-path", "staging-only", "no-observability"],
    domains: ["Web applications", "Infrastructure"],
    philosophy: "Clean code is not about style. It is about speed of change.",
    funFacts: [],
    email: "moiz@bpulse.dev",
  },
  {
    id: "hamza",
    name: "Hamza Khan",
    role: "Backend Engineer · Risk Coordination",
    funTitle: "",
    bio: "Hamza works on backend services, databases and infrastructure. He also coordinates questions about confidentiality agreements, IP assignment and handover with the studio.",
    years: "",
    record: [],
    photo: "/team/hamza.jpg",
    photoStatus: "Photo",
    availability: "unconfirmed",
    writeAbout:
      "The services, access and ownership terms your team needs to clarify before a handover.",
    stack: ["Node.js", "Python", "PostgreSQL", "AWS", "Docker"],
    focus: ["Backend engineering", "API design", "Databases", "Infrastructure"],
    signalsAddressed: ["no-release-owner", "scope-unbounded"],
    domains: ["Contracts", "Risk", "Backend services"],
    philosophy: "A good API is one you never have to think about twice.",
    funFacts: [],
    email: "hamza@bpulse.dev",
  },
  {
    id: "madiha",
    name: "Madiha Irfan",
    role: "SEO & Digital Marketing Specialist",
    funTitle: "",
    bio: "Madiha works on how people discover products in search engines, AI answers and app stores. She connects technical SEO and content strategy with analytics so teams can see which channels lead to enquiries.",
    years: "",
    record: [],
    photo: "/team/madiha.webp",
    photoStatus: "Photo",
    availability: "unconfirmed",
    writeAbout:
      "A page or app listing, the audience you want to reach and what you want visitors to do next.",
    stack: [
      "Google Search Console",
      "Google Analytics",
      "Google Tag Manager",
      "SEO",
      "GEO",
      "ASO",
      "AEO",
    ],
    focus: [
      "Technical SEO",
      "AI search",
      "App store optimization",
      "Analytics",
    ],
    signalsAddressed: [],
    domains: ["Organic search", "App stores", "Digital marketing"],
    philosophy: "The best operations are invisible. Everything just works.",
    funFacts: [],
    email: "madiha@bpulse.dev",
  },
];

const specialistMap = new Map(specialists.map((s) => [s.id, s]));

export function findSpecialist(id: string): Specialist | undefined {
  return specialistMap.get(id);
}

export function getSpecialist(id: string): Specialist {
  const s = findSpecialist(id);
  if (!s) throw new Error(`Unknown specialist: ${id}`);
  return s;
}
