import "server-only";
import { getProject } from "./projects";

/**
 * The master register.
 *
 * One place for the studio's own facts: the working divisions, the product
 * register, the people, the published catalog and the project register.
 *
 * Every entry carries a status, because a fact the studio has confirmed is
 * not the same as a fact it has not:
 *
 *   reported    supported by a dated conversation or an owner snapshot
 *   historical  an older entry, kept for context
 *   planned     a proposed configuration or assignment, not delivered
 *   unknown     not recovered
 *
 * A planned entry is never presented as delivered. Where the register is
 * silent, the entry says so instead of inventing a value.
 *
 * The entries cross-reference the published content by its own ids: a person
 * points at their bench profile (`specialistId`), a product points at the
 * projects it touches, and an offer points at the person who sells it.
 */

export type RegisterStatus = "reported" | "historical" | "planned" | "unknown";

export const registerStatusLabel: Record<RegisterStatus, string> = {
  reported: "Reported",
  historical: "Historical",
  planned: "Planned",
  unknown: "Not recovered",
};

/* ── Divisions ── */

export type Division = {
  id: string;
  name: string;
  lane: string;
  status: RegisterStatus;
};

/** Working names. Not a finalized legal or reporting structure. */
export const divisions: Division[] = [
  {
    id: "pulse-growth",
    name: "Pulse Growth",
    lane: "Demand creation, media and content research.",
    status: "planned",
  },
  {
    id: "pulse-infrastructure",
    name: "Pulse Infrastructure",
    lane: "Cloud, release and platform engineering.",
    status: "planned",
  },
];

/* ── Product register ── */

export type ProductOwnership =
  "internal" | "client-associated" | "company-asset" | "historical";

export type RegisterProduct = {
  id: string;
  slug: string;
  name: string;
  ownership: ProductOwnership;
  purpose: string;
  /** What is actually true today. */
  state: string;
  status: RegisterStatus;
  url?: string;
  ownerIds: string[];
  projectIds: string[];
  notClaimed: string[];
};

export const productRegister: RegisterProduct[] = [
  {
    id: "P01",
    slug: "relay",
    name: "Relay",
    ownership: "internal",
    purpose: "Human-in-the-loop growth and company operating system.",
    state:
      "Active engineering. Production cleanup reported; further local intelligence work not released.",
    status: "reported",
    url: "https://relay.bpulse.dev",
    ownerIds: ["aneeb"],
    projectIds: ["relay"],
    notClaimed: [
      "We do not publish revenue, pipeline value or conversion rates from it.",
      "We do not claim it is a product you can buy.",
    ],
  },
  {
    id: "P02",
    slug: "clipdesk",
    name: "Clipdesk",
    ownership: "internal",
    purpose: "Creator operating system: from research to publication.",
    state:
      "Desktop delivery reported. A pull request is open; merge and release not confirmed.",
    status: "reported",
    ownerIds: ["aneeb"],
    projectIds: ["clipdesk"],
    notClaimed: [
      "We do not claim a merged release or broad device certification.",
    ],
  },
  {
    id: "P03",
    slug: "studio",
    name: "Studio",
    ownership: "internal",
    purpose: "Content research and demand creation.",
    state:
      "The relationship to Clipdesk needs clarification; a separate release is unknown.",
    status: "unknown",
    ownerIds: [],
    projectIds: ["studio"],
    notClaimed: [
      "We do not claim an independent codebase or a separate release.",
    ],
  },
  {
    id: "P04",
    slug: "mythos",
    name: "Mythos Archive",
    ownership: "client-associated",
    purpose: "Mythology exploration and discovery.",
    state: "Engineering closure work; real-store launch gates unresolved.",
    status: "reported",
    ownerIds: [],
    projectIds: ["mythos-archive"],
    notClaimed: ["We do not claim the store launch is certified."],
  },
  {
    id: "P05",
    slug: "dream-catcher",
    name: "Dream Catcher",
    ownership: "client-associated",
    purpose: "Sanctuary-first immersive digital experience.",
    state:
      "Immersive 2.0, CMS and admin work reported; live status not verified.",
    status: "reported",
    ownerIds: [],
    projectIds: ["dream-catcher"],
    notClaimed: ["We do not claim a verified live status."],
  },
  {
    id: "P06",
    slug: "treewallet",
    name: "TreeWallet",
    ownership: "internal",
    purpose: "Reward verified tree planting in Lahore.",
    state:
      "Pre-launch and waitlist. Android first. No live credit issuance claimed.",
    status: "planned",
    ownerIds: [],
    projectIds: ["treewallet"],
    notClaimed: [
      "It is not a bank, an offset product or a live rewards program.",
    ],
  },
  {
    id: "P07",
    slug: "website",
    name: "Breakthrough Pulse website",
    ownership: "company-asset",
    purpose: "Brand, inbound demand, portfolio and research publishing.",
    state: "Website, repository and company page work underway.",
    status: "reported",
    ownerIds: ["aneeb"],
    projectIds: ["breakthrough-pulse"],
    notClaimed: [],
  },
  {
    id: "P08",
    slug: "execution-os",
    name: "Execution OS",
    ownership: "historical",
    purpose: "Team execution and operating workflows.",
    state:
      "September historical engineering context; current product status unknown.",
    status: "historical",
    ownerIds: [],
    projectIds: ["execution-os"],
    notClaimed: ["We do not claim it is a current product."],
  },
];

/* ── People register ── */

export type PersonStatus =
  "core" | "independent" | "proposed" | "candidate" | "historical";

export type RegisterPerson = {
  id: string;
  name: string;
  title: string;
  lane: string;
  status: PersonStatus;
  registerStatus: RegisterStatus;
  /** The published bench profile, where one exists. */
  specialistId?: string;
  productIds: string[];
  projectIds: string[];
  offerIds: string[];
  note: string;
};

export const peopleRegister: RegisterPerson[] = [
  {
    id: "aneeb",
    name: "Aneeb Iqbal",
    title: "Founder & Principal Engineer",
    lane: "AI systems, agentic engineering, local models, product direction.",
    status: "core",
    registerStatus: "reported",
    specialistId: "aneeb",
    productIds: ["relay", "clipdesk", "website"],
    projectIds: [
      "sba504",
      "oidc-authentication",
      "wearmeout",
      "boolerize",
      "anyplace-viewer",
      "agentic-content-workflow",
      "ai-knowledge-platform",
      "deepidv",
      "olx-mall",
      "dubizzle-motors",
      "sully",
      "myusta",
      "web3-trading-tool",
      "social-growth",
      "relay",
      "clipdesk",
      "studio",
      "treewallet",
      "breakthrough-pulse",
      "noti",
      "payment-integration",
    ],
    offerIds: ["A1", "A2", "A3", "A4"],
    note: "Founder. Reported from July 2026.",
  },
  {
    id: "fizza",
    name: "Fizza Iqbal",
    title: "AI Product Engineer & Software Architect",
    lane: "Premium SaaS architecture, applied AI, Rails and React, recovery.",
    status: "independent",
    registerStatus: "reported",
    specialistId: "fizza",
    productIds: [],
    projectIds: [
      "sba504",
      "visual-search-engine",
      "wearmeout",
      "digital-asset-management",
      "avenue-cms",
      "boolerize",
      "trading-bot",
      "screening",
      "mythos-archive",
      "prop-kay",
      "community-transport",
      "multivendor-gis",
      "deepidv",
      "olx-mall",
      "dubizzle-motors",
      "fullscript",
      "sully",
      "magaloop",
      "seniors-at-home",
      "mml",
      "saas-ia-sport",
      "foodkarma",
      "travelsmeet",
      "evidero",
      "no-code-migration",
    ],
    offerIds: ["F1", "F2", "F3"],
    note: "Independent practice; collaboration by agreement.",
  },
  {
    id: "zaira",
    name: "Zaira Iqbal",
    title: "SaaS & AI Full Stack Engineer",
    lane: "Workflow and CRM integration, MVP production, frontend and full-stack.",
    status: "core",
    registerStatus: "reported",
    specialistId: "zaira",
    productIds: [],
    projectIds: [
      "visual-search-engine",
      "digital-asset-management",
      "avenue-cms",
      "boolerize",
      "trading-bot",
      "gcp-firebase",
      "european-compliance-saas",
      "ai-chat-blockchain",
      "deepidv",
      "olx-mall",
      "dubizzle-motors",
      "fullscript",
      "sully",
      "magaloop",
      "myusta",
      "tyfany",
      "treewallet",
      "minio",
      "evidero",
      "noti",
    ],
    offerIds: ["Z1", "Z2", "Z3"],
    note: "Spelling and identity to confirm.",
  },
  {
    id: "mehak",
    name: "Mehak Seedat",
    title: "Solution Architect",
    lane: "Compliance workflows, specifications, system design.",
    status: "historical",
    registerStatus: "historical",
    specialistId: "mehak",
    productIds: ["relay"],
    projectIds: [
      "oidc-authentication",
      "anyplace-viewer",
      "agentic-content-workflow",
      "deepidv",
      "olx-mall",
      "dubizzle-motors",
      "fullscript",
      "relay",
      "third-app",
      "nexacare",
      "leaguesgg",
      "undercover-agent",
      "wewash",
      "plena",
      "blocksentry",
      "cloudflight",
      "cosell",
      "social-automation",
      "trip-planner",
    ],
    offerIds: [],
    note: "",
  },
  {
    id: "hassan",
    name: "Hassan Saulat",
    title: "DevOps Engineer",
    lane: "AWS, Docker, Terraform, Kubernetes, CI and release.",
    status: "proposed",
    registerStatus: "reported",
    specialistId: "hassan",
    productIds: [],
    projectIds: [
      "visual-search-engine",
      "digital-asset-management",
      "avenue-cms",
      "trading-bot",
      "european-compliance-saas",
      "ai-chat-blockchain",
      "deepidv",
      "olx-mall",
      "fullscript",
      "sully",
      "no-code-migration",
    ],
    offerIds: ["H1", "H2", "H3"],
    note: "Title proposed; live profile stats unknown.",
  },
  {
    id: "madiha",
    name: "Madiha Irfan",
    title: "SEO & Digital Marketing Specialist",
    lane: "AI search, technical search, app store optimization, analytics, content growth.",
    status: "core",
    registerStatus: "reported",
    specialistId: "madiha",
    productIds: [],
    projectIds: [
      "wearmeout",
      "mythos-archive",
      "relay",
      "breakthrough-pulse",
      "evidero",
    ],
    offerIds: ["M1", "M2", "M3", "M4"],
    note: "",
  },
  {
    id: "aleena",
    name: "Aleena Saman",
    title: "Full Stack & AI Developer",
    lane: "Retrieval, LLM features, AI agents, vector search, full-stack delivery.",
    status: "core",
    registerStatus: "reported",
    specialistId: "aleena",
    productIds: ["mythos"],
    projectIds: [
      "wearmeout",
      "mythos-archive",
      "european-compliance-saas",
      "evidero",
    ],
    offerIds: [],
    note: "",
  },
  {
    id: "najiullah",
    name: "NajiUllah",
    title: "AI / ML Expert",
    lane: "Retrieval, models, evaluation and model operations.",
    status: "historical",
    registerStatus: "historical",
    specialistId: "najiullah",
    productIds: [],
    projectIds: ["mythos-archive", "deepidv", "sully", "clearance"],
    offerIds: [],
    note: "",
  },
  {
    id: "moiz",
    name: "Moiz",
    title: "Full Stack Engineer",
    lane: "Full-stack delivery, interfaces and APIs.",
    status: "core",
    registerStatus: "reported",
    specialistId: "moiz",
    productIds: [],
    projectIds: [],
    offerIds: [],
    note: "",
  },
  {
    id: "hamza",
    name: "Hamza Khan",
    title: "Backend Engineer · Legal & Risk Owner",
    lane: "APIs, infrastructure, contracts, IP and risk routing.",
    status: "core",
    registerStatus: "reported",
    specialistId: "hamza",
    productIds: [],
    projectIds: [],
    offerIds: [],
    note: "",
  },
  {
    id: "beenish",
    name: "Beenish",
    title: "Brand, content and AI video",
    status: "proposed",
    registerStatus: "unknown",
    productIds: [],
    projectIds: [],
    offerIds: [],
    lane: "Brand, content and AI video",
    note: "No public profile authorization.",
  },
  {
    id: "daud",
    name: "Daud / Dawood",
    title: "Business development",
    status: "candidate",
    registerStatus: "unknown",
    productIds: ["relay"],
    projectIds: ["relay"],
    offerIds: [],
    lane: "Business development",
    note: "No public profile authorization.",
  },
  {
    id: "ahmad",
    name: "Ahmad",
    title: "Business development",
    status: "historical",
    registerStatus: "unknown",
    productIds: ["relay"],
    projectIds: ["relay"],
    offerIds: [],
    lane: "Business development",
    note: "No public profile authorization.",
  },
  {
    id: "anas",
    name: "Anas",
    title: "Profile record",
    status: "historical",
    registerStatus: "unknown",
    productIds: ["relay"],
    projectIds: ["relay"],
    offerIds: [],
    lane: "Profile record",
    note: "No public profile authorization.",
  },
  {
    id: "abdullah",
    name: "Abdullah",
    title: "Historical association",
    status: "historical",
    registerStatus: "unknown",
    productIds: [],
    projectIds: [],
    offerIds: [],
    lane: "Historical association",
    note: "No public profile authorization.",
  },
  {
    id: "suhaib",
    name: "Suhaib",
    title: "Historical association",
    status: "historical",
    registerStatus: "unknown",
    productIds: [],
    projectIds: [],
    offerIds: [],
    lane: "Historical association",
    note: "No public profile authorization.",
  },
  {
    id: "mazar",
    name: "Mazar Khan",
    title: "Historical association",
    status: "historical",
    registerStatus: "unknown",
    productIds: [],
    projectIds: [],
    offerIds: [],
    lane: "Historical association",
    note: "No public profile authorization.",
  },
];

/* ── Catalog ── */

export type CatalogOffer = {
  id: string;
  personId: string;
  title: string;
  starter: string;
  standard: string;
  advanced: string;
  tags: string[];
  status: RegisterStatus;
  note?: string;
};

/**
 * Per-person catalog listings. Planned tiers are not verified live prices;
 * the published ladder on /pricing remains the studio's own price list.
 */
export const catalog: CatalogOffer[] = [
  {
    id: "A1",
    personId: "aneeb",
    title: "Build an AI agent for a business workflow",
    starter: "$450 · 5 days · one workflow",
    standard: "$1,400 · 12 days · two tools, approval and logging",
    advanced: "$3,200 · 24 days · three tools, retry and release",
    tags: ["Python", "AI agents", "API integration"],
    status: "planned",
  },
  {
    id: "A2",
    personId: "aneeb",
    title: "Build a grounded AI knowledge assistant",
    starter: "$550 · 7 days · one corpus, citations",
    standard: "$1,800 · 15 days · access controls, evaluation",
    advanced: "$4,000 · 30 days · multiple sources, monitoring",
    tags: ["RAG", "LLMs", "Python", "vector search"],
    status: "planned",
  },
  {
    id: "A3",
    personId: "aneeb",
    title: "Audit and improve your AI application",
    starter: "$350 · 3 days · architecture and risk report",
    standard: "$1,100 · 10 days · one workflow fixed",
    advanced: "$2,600 · 20 days · reliability, evaluation, runbook",
    tags: ["AI integration", "architecture", "evaluation"],
    status: "planned",
  },
  {
    id: "A4",
    personId: "aneeb",
    title: "Mobile app development",
    starter: "20 days · 3 screens",
    standard: "45 days · 6 screens",
    advanced: "70 days · 25+ screens",
    tags: ["React Native", "mobile"],
    status: "planned",
    note: "An earlier configured catalog; prices not recovered.",
  },
  {
    id: "F1",
    personId: "fizza",
    title:
      "A custom AI-powered application, intelligent agent or SaaS integration",
    starter: "$750 · 7 days · one provider or feature",
    standard: "$2,500 · 21 days · up to 2 integrations, 3 screens",
    advanced: "$6,000 · 35 days · up to 3 workflows, 6 screens",
    tags: ["AI Integration", "Generative AI", "SaaS"],
    status: "planned",
  },
  {
    id: "F2",
    personId: "fizza",
    title: "SaaS application architecture and full-stack development",
    starter: "Not recovered",
    standard: "Not recovered",
    advanced: "Not recovered",
    tags: ["SaaS", "architecture", "full-stack", "React", "Rails"],
    status: "unknown",
  },
  {
    id: "F3",
    personId: "fizza",
    title: "A reliable production app from your AI-built prototype or MVP",
    starter: "$450 · 5 days · audit, report only",
    standard: "$1,500 · 14 days · up to 3 issues, one flow",
    advanced: "$4,500 · 30 days · up to 5 issues, release checklist",
    tags: ["Full-Stack", "Architecture", "Bug Fix", "Testing"],
    status: "planned",
  },
  {
    id: "Z1",
    personId: "zaira",
    title: "Automate one repetitive business workflow",
    starter: "$180 · 4 days · trigger and 2 actions",
    standard: "$550 · 9 days · up to 4 systems",
    advanced: "$1,400 · 18 days · 2 workflows, approval and monitoring",
    tags: ["n8n", "Make", "API integration"],
    status: "planned",
  },
  {
    id: "Z2",
    personId: "zaira",
    title: "Connect your CRM with forms and AI",
    starter: "$200 · 4 days · mapping and dedupe",
    standard: "$650 · 10 days · enrichment and routing",
    advanced: "$1,600 · 20 days · 2 integrations, error queue",
    tags: ["CRM", "webhooks", "automation"],
    status: "planned",
  },
  {
    id: "Z3",
    personId: "zaira",
    title: "Fix your Lovable or Supabase MVP",
    starter: "$250 · 4 days · audit and repair plan",
    standard: "$800 · 10 days · one auth or RLS fix, tests",
    advanced: "$1,900 · 21 days · bounded hardening and handover",
    tags: ["Supabase", "RLS", "full-stack"],
    status: "planned",
  },
  {
    id: "H1",
    personId: "hassan",
    title: "Reliable Docker release and automated CI and CD pipeline",
    starter: "$150 · 3 days · one service",
    standard: "$450 · 7 days · 2 services, 1 pipeline",
    advanced: "$1,200 · 14 days · 3 services, staging and production, rollback",
    tags: ["Docker", "DevOps", "CI/CD", "Linux"],
    status: "planned",
  },
  {
    id: "H2",
    personId: "hassan",
    title: "Secure AWS cloud infrastructure using Terraform",
    starter: "$250 · 4 days · 3 resource types",
    standard: "$750 · 10 days · 6 resource types",
    advanced: "$2,000 · 21 days · 2 environments, 8 types",
    tags: ["AWS", "Terraform", "DevOps", "IaC"],
    status: "planned",
  },
  {
    id: "H3",
    personId: "hassan",
    title: "DevOps infrastructure audit and practical reliability improvements",
    starter: "$150 · 2 days · read-only review",
    standard: "$500 · 7 days · 2 fixes",
    advanced: "$1,250 · 14 days · 4 fixes and a runbook",
    tags: ["DevOps", "AWS", "Docker", "Kubernetes", "Linux"],
    status: "planned",
  },
  {
    id: "M1",
    personId: "madiha",
    title: "SEO, GEO and AEO audit for your website",
    starter: "$40 · 3 days · 1 page, 10 keywords",
    standard: "$100 · 5 days · 5 pages, 30 keywords",
    advanced: "$225 · 10 days · 10 pages, 60 keywords",
    tags: ["SEO", "keyword research", "technical SEO"],
    status: "planned",
  },
  {
    id: "M2",
    personId: "madiha",
    title: "Digital marketing and content growth strategy",
    starter: "$50 · 3 days · 2 channels",
    standard: "$125 · 7 days · 4 channels, 50 keywords",
    advanced: "$275 · 14 days · 6 channels, 100 keywords",
    tags: ["Digital Marketing", "Content Strategy", "SEO"],
    status: "planned",
  },
  {
    id: "M3",
    personId: "madiha",
    title: "App Store Optimization",
    starter: "$40 · 3 days · 1 platform, 20 keywords",
    standard: "$90 · 5 days · 1 platform, 50 keywords",
    advanced: "$175 · 7 days · 2 platforms, 100 keywords",
    tags: ["ASO", "app store", "keyword research"],
    status: "planned",
  },
  {
    id: "M4",
    personId: "madiha",
    title: "GA4 and GTM analytics and conversion tracking",
    starter: "Not recovered · 3 days · analytics audit",
    standard: "Not recovered · 5 days · tracking setup",
    advanced: "Not recovered · 7 days · complete setup and dashboard",
    tags: ["Google Analytics", "GTM", "Web Analytics"],
    status: "unknown",
  },
];

/* ── Project register ── */

/** Internal evidence only. People are candidates, never automatically published.
 * "example" connects to a separately written design study or studio project.
 * Source lines refer to the local 23 Dec register. Original records stay offline.
 */
/** Reference allows a named product study only. Personal attribution remains gated. */
export type ProjectRecord = {
  id: string;
  name: string;
  publication: "held" | "reference" | "studio" | "out-of-scope" | "excluded";
  sourceLines: number[];
  aliases: string[];
  scope: string;
  people: string[];
  technologies: string[];
  work: string[];
  outcome: string | null;
  status: RegisterStatus;
  evidence: string;
  example?: string;
  /** Reported for the engagement as a whole. Never assign this to every candidate. */
  reportedRole?: string;
  possibleAliases?: string[];
  capabilities: string[];
  /** Product context only. These URLs cannot verify delivery or publication rights. */
  productReferences?: string[];
};
type InternalRecord = Omit<ProjectRecord, "capabilities" | "publication"> & {
  publication: Exclude<ProjectRecord["publication"], "studio">;
  capabilities?: string[];
};
type StudioReference = Pick<
  ProjectRecord,
  "id" | "name" | "sourceLines" | "aliases" | "people" | "status" | "evidence"
> & { publication: "studio" };
const records: (InternalRecord | StudioReference)[] = [
  {
    id: "sba504",
    name: "SBA 504 Loan Hub",
    publication: "reference",
    sourceLines: [41],
    scope:
      "A static-first publishing system for commercial lending pages and lead capture.",
    people: ["fizza", "aneeb"],
    aliases: [],
    technologies: ["Astro", "Sanity", "Vercel", "GA4", "JSON-LD"],
    work: [
      "Template architecture and CMS schemas",
      "Lead forms, analytics and technical SEO",
      "Account transfer and post-launch repair",
    ],
    outcome: "Site handover and a post-launch fix reported.",
    status: "historical",
    evidence: "Confirm role and permission before any public use.",
    example: "sba504",
    reportedRole: "Full-stack engineering",
    possibleAliases: ["financial-services-website", "sba-504"],
  },
  {
    id: "visual-search-engine",
    name: "appranker.io",
    publication: "held",
    sourceLines: [57],
    scope: "Software discovery and codebase consolidation.",
    people: ["fizza", "zaira", "hassan"],
    aliases: [],
    technologies: [
      "React",
      "Next.js",
      "Node.js",
      "TypeScript",
      "Tailwind CSS",
      "shadcn/ui",
      "Framer Motion",
      "Base44",
      "Python",
    ],
    work: [
      "Figma interface and animation work",
      "Prototype, database and frontend consolidation",
      "Search refinements after launch",
    ],
    outcome: "Two phases reported. Reconcile individual scope.",
    status: "historical",
    evidence: "Confirm role and permission before any public use.",
    example: "visual-discovery",
    reportedRole: "Full-stack engineering",
  },
  {
    id: "oidc-authentication",
    name: "OIDC authentication",
    publication: "held",
    sourceLines: [75],
    scope:
      "Introducing OpenID Connect into a Next.js application with existing session behaviour.",
    people: ["aneeb", "mehak"],
    aliases: [],
    technologies: ["Next.js", "OpenID Connect"],
    work: [
      "OpenID Connect migration in an existing application",
      "Session integration and lifecycle checks",
    ],
    outcome: "Authentication migration reported complete.",
    status: "unknown",
    evidence: "Confirm role and permission before any public use.",
    example: "sign-in",
    reportedRole: "Full-stack engineering",
  },
  {
    id: "wearmeout",
    name: "WearMeOut AI",
    publication: "reference",
    sourceLines: [92],
    scope:
      "Connecting a bilingual storefront to image generation, moderation, payments and print approval.",
    people: ["fizza", "aneeb", "aleena", "madiha"],
    aliases: [],
    technologies: [
      "React",
      "Firebase",
      "Firestore",
      "Firebase Auth",
      "Replicate",
      "fal.ai",
      "OpenAI Vision",
      "Tap Payments",
      "Vercel",
      "OpenAI Vision API",
    ],
    work: [
      "Firebase data and sign-in providers",
      "Image generation and moderation",
      "Payments, orders and administration",
    ],
    outcome:
      "Application build reported. The public landing page cannot substantiate the application.",
    status: "reported",
    evidence: "The scope of each person's part is to verify.",
    example: "wearmeout",
    reportedRole: "Full-stack engineering",
    possibleAliases: ["saudi-ai-commerce", "ecommerce-backend"],
    productReferences: ["https://wearmeout.ai/"],
  },
  {
    id: "digital-asset-management",
    name: "Digital asset management",
    publication: "held",
    sourceLines: [125],
    scope:
      "A bilingual media library that gives partners access to their own brand assets.",
    people: ["fizza", "zaira", "hassan"],
    aliases: [],
    technologies: [
      "React",
      "Next.js",
      "Tailwind CSS",
      "Better Auth",
      "TanStack",
      "CDN",
      "BetterAuth",
    ],
    work: [
      "English and Spanish portal",
      "Internal uploads and external downloads",
      "Role-based access",
    ],
    outcome:
      "Delivery of a bilingual asset portal reported. Confirm CMS and storage choices.",
    status: "historical",
    evidence: "Confirm role and permission before any public use.",
    example: "asset-library",
    reportedRole: "Full-stack engineering",
  },
  {
    id: "avenue-cms",
    name: "Avenue CMS / Yotpo",
    publication: "held",
    sourceLines: [141],
    scope: "A product-specific review widget inside an existing store.",
    people: ["fizza", "zaira", "hassan"],
    aliases: [],
    technologies: ["Ruby on Rails", "Avenue CMS", "Yotpo"],
    work: [
      "Connect the review provider to the Rails store",
      "Bind widgets to individual products",
    ],
    outcome: "Per-product review widget reported.",
    status: "historical",
    evidence: "Confirm role and permission before any public use.",
    example: "review-integration",
    reportedRole: "Backend integration",
  },
  {
    id: "boolerize",
    name: "Boolerize",
    publication: "reference",
    sourceLines: [163, 188],
    scope:
      "Boolean query tools, saved searches and notifications in a browser extension.",
    people: ["fizza", "aneeb", "zaira"],
    aliases: ["Chrome extension"],
    technologies: [
      "WXT",
      "Vite",
      "Svelte",
      "TypeScript",
      "Ruby on Rails",
      "REST",
      "JWT",
      "Meilisearch",
      "Vitest",
      "RSpec",
    ],
    work: [
      "Extension interface, notifications and third-party integrations",
      "Boolean search, filtering and indexing",
      "API and automated checks",
    ],
    outcome:
      "Extension and sourcing product grouped for review. Shared role boundaries unresolved.",
    status: "reported",
    evidence: "Shared attribution to resolve.",
    example: "boolerize",
    reportedRole: "Browser extension and API integration",
    productReferences: [
      "https://www.boolerize.com/",
      "https://chromewebstore.google.com/detail/Boolerize%20Extension/bicbinbmfcfppfdfiipggielleegpbel",
    ],
  },
  {
    id: "trading-bot",
    name: "Kalshi bot release",
    publication: "held",
    sourceLines: [214],
    scope: "Release and documentation only. Original Python bot by client.",
    people: ["fizza", "zaira", "hassan"],
    aliases: [],
    technologies: [
      "Python",
      "Flask",
      "Gunicorn",
      "Railway",
      "Kalshi API",
      "Discord webhooks",
    ],
    work: [
      "Configure hosting and environment for an existing client program",
      "Process setup, notifications and handover notes",
    ],
    outcome:
      "Hosting and documentation only. Application authorship remains with the client.",
    status: "historical",
    evidence: "Confirm role and permission before any public use.",
    example: "background-workers",
    reportedRole: "Infrastructure",
  },
  {
    id: "gcp-firebase",
    name: "Booking and invoicing migration",
    publication: "held",
    sourceLines: [230],
    scope:
      "Ongoing. Plan to preserve Swift, Kotlin and React Native clients through the Firebase move.",
    people: ["zaira"],
    aliases: [],
    technologies: [
      "Swift",
      "Kotlin",
      "React Native",
      "GCP",
      "MongoDB",
      "Firestore",
      "Firebase Auth",
      "Cloud Storage",
      "Firebase Hosting",
    ],
    work: [
      "Database and cloud migration",
      "Authentication and storage setup",
      "Compatibility with existing web and native clients",
    ],
    outcome: null,
    status: "reported",
    evidence: "Confirm role and permission before any public use.",
    reportedRole: "Full-stack migration",
    capabilities: ["cloud", "mobile", "architecture"],
  },
  {
    id: "anyplace-viewer",
    name: "Anyplace Viewer",
    publication: "held",
    sourceLines: [248],
    scope: "Testing indoor movement estimates from a phone’s motion sensors.",
    people: ["aneeb", "mehak"],
    aliases: [],
    technologies: ["Device sensors", "Pedestrian dead reckoning"],
    work: [
      "Sensor ingestion and pedestrian dead reckoning",
      "Compare position estimates with the existing positioning framework",
    ],
    outcome: "Positioning comparison reported.",
    status: "unknown",
    evidence: "Confirm role and permission before any public use.",
    example: "indoor-navigation",
    reportedRole: "Mobile engineering",
  },
  {
    id: "agentic-content-workflow",
    name: "Agentic content and marketing",
    publication: "held",
    sourceLines: [263],
    scope:
      "Connecting research agents and image services in an editorial workflow.",
    people: ["aneeb", "mehak"],
    aliases: [],
    technologies: [
      "Langflow",
      "Node.js",
      "Trend APIs",
      "Image generation APIs",
    ],
    work: [
      "Prototype improvements and persona workflows",
      "Trend and image service integration",
      "Architecture mapping and setup notes",
    ],
    outcome: "Workflow documentation for nontechnical users reported.",
    status: "reported",
    evidence: "A historical contract.",
    example: "editorial-agents",
    reportedRole: "AI automation",
  },
  {
    id: "screening",
    name: "Technical candidate screening",
    publication: "held",
    sourceLines: [278],
    scope:
      "Evaluation only. Interviewed for a commerce platform. No implementation credit.",
    people: ["fizza"],
    aliases: [],
    technologies: [
      "React",
      "TypeScript",
      "Next.js",
      "Express.js",
      "PostgreSQL",
    ],
    work: ["Evaluate web engineering candidates and document findings"],
    outcome: "Assessment work only.",
    status: "historical",
    evidence: "Confirm role and permission before any public use.",
    reportedRole: "Technical assessment",
    capabilities: ["web"],
  },
  {
    id: "mythos-archive",
    name: "Mythos Archive",
    publication: "reference",
    sourceLines: [669, 296, 807, 809],
    scope:
      "Client-associated mythology app and subscription work. Release unconfirmed. No architecture sprint transfer.",
    people: ["fizza", "aleena", "madiha", "najiullah"],
    aliases: [],
    technologies: ["React Native", "Expo", "Supabase", "RevenueCat"],
    work: [
      "Mythology discovery on mobile",
      "Subscription purchase, restore and account entitlements",
    ],
    outcome:
      "Engineering closure reported. Store launch and billing acceptance unresolved.",
    status: "reported",
    evidence: "Store launch gates unresolved.",
    reportedRole: "Mobile engineering",
    capabilities: ["mobile", "integrations"],
  },
  {
    id: "ai-knowledge-platform",
    name: "AI Knowledge Platform",
    publication: "held",
    sourceLines: [296, 807],
    scope:
      "Separate discovery engagement. Roadmap, relationship modelling, query routing, moderation and security plan.",
    people: ["aneeb"],
    aliases: [],
    technologies: ["OWASP"],
    work: [
      "Content and relationship models",
      "Query routing, moderation and security approach",
      "Repository setup, phased roadmap and risk assessment",
    ],
    outcome:
      "Discovery and architecture sprint. No implementation or app release attributed.",
    status: "reported",
    evidence: "An architecture sprint.",
    example: "knowledge-architecture",
    reportedRole: "Technical architecture",
  },
  {
    id: "prop-kay",
    name: "Résido / PropKay",
    publication: "held",
    sourceLines: [322, 758, 817],
    scope:
      "Property SaaS. Shared record for role portals, MFA, screening, real-time chat, payments and notifications.",
    people: ["fizza"],
    aliases: ["Résido", "PropKay"],
    technologies: ["React", "TypeScript", "WebSockets", "Firebase", "Vercel"],
    work: [
      "Role-specific property portals",
      "Authentication and tenant screening",
      "Real-time messaging, payments and notifications",
    ],
    outcome: null,
    status: "reported",
    evidence:
      "The contract started in November 2025; current status to verify.",
    reportedRole: "Full-stack engineering",
    capabilities: ["saas", "integrations", "security"],
  },
  {
    id: "community-transport",
    name: "Community transport",
    publication: "held",
    sourceLines: [338],
    scope:
      "Booking, role portals, dispatch and maps. Review and further work reported. Confirm status independently.",
    people: ["fizza"],
    aliases: [],
    technologies: ["Next.js", "Firebase", "Maps"],
    work: [
      "Existing application and scalability review",
      "Dispatch, maps and role-specific portals",
    ],
    outcome: "Current engagement status needs independent confirmation.",
    status: "reported",
    evidence: "Scope and current status unknown.",
    reportedRole: "Senior full-stack engineering",
    capabilities: ["web", "integrations"],
  },
  {
    id: "multivendor-gis",
    name: "Multivendor GIS",
    publication: "held",
    sourceLines: [356],
    scope: "Title only. Engineering scope missing.",
    people: ["fizza"],
    aliases: [],
    technologies: [],
    work: [],
    outcome: null,
    status: "reported",
    evidence: "Reported October 2025; scope to verify.",
  },
  {
    id: "european-compliance-saas",
    name: "European compliance SaaS",
    publication: "held",
    sourceLines: [374],
    scope:
      "Tenant isolation and administrative controls for a compliance product.",
    people: ["zaira", "aleena", "hassan"],
    aliases: [],
    technologies: ["Lovable", "Row-level security", "Multi-tenancy"],
    work: [
      "Harden a pre-existing MVP",
      "Row-level policies and tenant isolation",
      "Administrative interface",
    ],
    outcome:
      "Tenant isolation and administrative work reported. No regulatory certification implied.",
    status: "reported",
    evidence: "The relationship to Evidero is not confirmed.",
    example: "tenant-isolation",
    reportedRole: "Full-stack engineering",
  },
  {
    id: "ai-chat-blockchain",
    name: "Conversational transactions",
    publication: "held",
    sourceLines: [393],
    scope:
      "Generation and validation, protected media, deposit and settlement logic. In progress.",
    people: ["zaira", "hassan"],
    aliases: [],
    technologies: [
      "Next.js",
      "React",
      "Node.js",
      "NestJS",
      "PostgreSQL",
      "WebSockets",
      "AWS S3",
      "CloudFront",
      "IAM",
      "OpenAI API",
      "AWS IAM",
      "AWS CloudFront",
    ],
    work: [
      "Conversation and validation workflow",
      "Media storage and integrity checks",
      "Settlement and real-time messaging",
    ],
    outcome: null,
    status: "reported",
    evidence: "Confirm role and permission before any public use.",
    reportedRole: "Full-stack engineering",
    possibleAliases: ["joseph-platforms"],
    capabilities: ["ai", "web", "integrations"],
  },
  {
    id: "deepidv",
    name: "DeepIDV",
    publication: "reference",
    sourceLines: [415],
    scope:
      "A visual workflow builder and an embeddable React SDK for identity checks.",
    people: ["aneeb", "fizza", "zaira", "mehak", "najiullah", "hassan"],
    aliases: [],
    technologies: ["React", "Next.js", "Node.js", "REST"],
    work: [
      "Modular verification workflow builder",
      "React integration kit",
      "API and application integration",
    ],
    outcome: "Frontend modules reported. No company-wide performance claims.",
    status: "reported",
    evidence: "Attribution to verify.",
    example: "deepidv",
    reportedRole: "Senior frontend engineering",
    productReferences: ["https://www.deepidv.com/"],
  },
  {
    id: "olx-mall",
    name: "OLX Mall / Unimog",
    publication: "reference",
    sourceLines: [438],
    scope: "Historical logistics systems experience. Leadership unresolved.",
    people: ["fizza", "aneeb", "zaira", "mehak", "hassan"],
    aliases: [],
    technologies: [
      "Ruby on Rails",
      "MySQL",
      "AWS Lambda",
      "React",
      "Next.js",
      "React Native",
    ],
    work: [
      "Carrier adapters and shared shipment interface",
      "Role-based visibility",
      "Package lifecycle state machine",
    ],
    outcome: "Historical work. Leadership wording conflicts between accounts.",
    status: "historical",
    evidence: "Confirm role and permission before any public use.",
    example: "olx-mall",
    reportedRole: "Historical logistics engineering",
  },
  {
    id: "dubizzle-motors",
    name: "Dubizzle Motors",
    publication: "reference",
    sourceLines: [457],
    scope: "Historical mobile migration. Leadership unresolved.",
    people: ["fizza", "aneeb", "zaira", "mehak"],
    aliases: ["dubizzle"],
    technologies: [
      "React Native",
      "NativeBase",
      "Node.js",
      "Vue.js",
      "AWS EC2",
      "AWS Cloud9",
      "Shopify APIs",
    ],
    work: [
      "React Native component library",
      "Vehicle editor and search",
      "Dealer views and analytics",
    ],
    outcome:
      "Migration work reported. Leadership and individual scope remain unresolved.",
    status: "historical",
    evidence: "Details not recovered.",
    example: "dubizzle-motors",
    reportedRole: "Historical mobile engineering",
  },
  {
    id: "fullscript",
    name: "Fullscript",
    publication: "reference",
    sourceLines: [474],
    scope: "Emerson catalog only.",
    people: ["fizza", "zaira", "mehak", "hassan"],
    aliases: [],
    technologies: [
      "Ruby on Rails",
      "React",
      "GraphQL",
      "PostgreSQL",
      "Node.js",
      "Cypress",
    ],
    work: [
      "Emerson catalog filters, product detail, settings and checkout",
      "GraphQL inventory updates",
      "Cypress regression coverage",
    ],
    outcome:
      "Catalog work only. Employer and individual scope need confirmation.",
    status: "historical",
    evidence:
      "Attribution is candidate-level; the employer relationship is not confirmed.",
    example: "fullscript",
    reportedRole: "Historical catalog engineering",
    productReferences: ["https://fullscript.com/"],
  },
  {
    id: "sully",
    name: "Sully AI",
    publication: "reference",
    sourceLines: [493],
    scope:
      "Moving the data layer behind patient dashboards and electronic health record integrations.",
    people: ["fizza", "aneeb", "zaira", "najiullah", "hassan"],
    aliases: [],
    technologies: [
      "React",
      "Vite",
      "Node.js",
      "Firebase",
      "MongoDB",
      "Mongoose",
      "Stripe",
      "Python",
    ],
    work: [
      "Database migration from Firebase to MongoDB",
      "Patient dashboard and visit workflow",
      "APIs for health record integration",
    ],
    outcome:
      "Migration and feature work reported. No organizational outcomes or certification attributed.",
    status: "historical",
    evidence:
      "Module-level attribution required; no compliance certification is claimed.",
    example: "sully",
    reportedRole: "Historical health software engineering",
  },
  {
    id: "magaloop",
    name: "Magaloop",
    publication: "reference",
    sourceLines: [508],
    scope:
      "A multi-vendor cart with dynamic pricing, inventory sync and order fulfilment.",
    people: ["fizza", "zaira"],
    aliases: [],
    technologies: [
      "Ruby on Rails",
      "GraphQL",
      "REST",
      "Node.js",
      "NestJS",
      "Next.js",
      "React Native",
    ],
    work: [
      "Multi-vendor carts and tiered pricing",
      "REST and GraphQL endpoints",
      "Inventory and order jobs, real-time notifications",
    ],
    outcome: "Backend components reported. Commercial results unverified.",
    status: "historical",
    evidence: "Conversion metrics are not publishable without evidence.",
    example: "magaloop",
    reportedRole: "Historical senior full-stack engineering",
  },
  {
    id: "myusta",
    name: "MyUsta",
    publication: "reference",
    sourceLines: [526],
    scope:
      "Natural-language search and professional matching for a home services marketplace.",
    people: ["aneeb", "zaira"],
    aliases: [],
    technologies: ["Python", "LangChain", "AWS Lambda"],
    work: [
      "Provider recommendation by job, location and ratings",
      "Language model search",
      "Booking workflows and cloud functions",
    ],
    outcome: "Matching and booking scope reported.",
    status: "historical",
    evidence: "Attribution is candidate-level.",
    example: "myusta",
    reportedRole: "AI engineering",
    productReferences: ["https://app.myusta.al/"],
  },
  {
    id: "web3-trading-tool",
    name: "Web3 trading tool",
    publication: "held",
    sourceLines: [545],
    scope:
      "Analytics dashboard, trade logic and pre-trade checks. No performance claims.",
    people: ["aneeb"],
    aliases: [],
    technologies: [
      "Next.js",
      "NestJS",
      "Web3.js",
      "TypeScript",
      "PostgreSQL",
      "AWS",
      "Nx",
    ],
    work: ["Analytics interface", "Trading workflow and pre-trade checks"],
    outcome: null,
    status: "historical",
    evidence: "Confirm role and permission before any public use.",
    reportedRole: "Web application engineering",
    capabilities: ["web", "integrations"],
  },
  {
    id: "social-growth",
    name: "Social growth tooling",
    publication: "held",
    sourceLines: [558],
    scope:
      "Post scheduling, analytics, subscription billing and edge caching. Product name unconfirmed.",
    people: ["aneeb"],
    aliases: [],
    technologies: [
      "Next.js",
      "Cloudflare Workers",
      "Node.js",
      "MongoDB",
      "Stripe",
    ],
    work: [
      "Publishing workflow and analytics",
      "Subscription billing and edge caching",
    ],
    outcome: null,
    status: "unknown",
    evidence: "Confirm role and permission before any public use.",
    reportedRole: "Web application engineering",
    capabilities: ["saas", "cloud"],
  },
  {
    id: "seniors-at-home",
    name: "Nomadic Care / Safe Watch",
    publication: "held",
    sourceLines: [577],
    scope:
      "Mobile calibration and Android test build delivered. Detection unverified. Provider directory belongs to client.",
    people: ["fizza"],
    aliases: ["Safe Watch"],
    technologies: [
      "Android",
      "iOS",
      "camera",
      "body tracking",
      "Silver Bullet",
      "Claude Code",
    ],
    work: [
      "Device calibration and mobile builds",
      "Keep provider directory work separate from mobile scope",
    ],
    outcome: "Android test build delivered. Detection remains unverified.",
    status: "reported",
    evidence: "Scope and current status unknown.",
    reportedRole: "Mobile engineering",
    capabilities: ["mobile"],
  },
  {
    id: "tyfany",
    name: "Tyfany",
    publication: "held",
    sourceLines: [596],
    scope:
      "Client list and local admin checks reported. Database work in progress. Visibility tracker planned separately within the engagement.",
    people: ["zaira"],
    aliases: [],
    technologies: ["Vercel", "Supabase"],
    work: [
      "Client list and administrative checks",
      "Database work in progress",
      "Visibility tracker planned",
    ],
    outcome: "Partial progress only. Final handoff missing.",
    status: "reported",
    evidence: "Confirm role and permission before any public use.",
    reportedRole: "Web application engineering",
    capabilities: ["web"],
  },
  {
    id: "mml",
    name: "MML",
    publication: "excluded",
    sourceLines: [613, 811, 815],
    scope: "Permanently excluded from public use.",
    people: ["fizza"],
    aliases: ["logistics"],
    technologies: [],
    work: [],
    outcome: null,
    status: "unknown",
    evidence: "excluded",
  },
  {
    id: "relay",
    name: "Relay",
    publication: "studio",
    sourceLines: [627],
    people: ["aneeb", "madiha", "mehak", "anas", "ahmad", "daud"],
    aliases: [],
    status: "reported",
    evidence: "studio",
  },
  {
    id: "clipdesk",
    name: "Clipdesk",
    publication: "studio",
    sourceLines: [647],
    people: ["aneeb"],
    aliases: [],
    status: "reported",
    evidence: "studio",
  },
  {
    id: "studio",
    name: "Studio",
    publication: "held",
    sourceLines: [661],
    scope:
      "Editorial research concept. Potential overlap with Clipdesk. No separate release.",
    people: ["aneeb"],
    aliases: [],
    technologies: [],
    work: [],
    outcome: null,
    status: "unknown",
    evidence: "Confirm role and permission before any public use.",
    capabilities: [],
  },
  {
    id: "dream-catcher",
    name: "Dream Catcher",
    publication: "held",
    sourceLines: [687],
    scope:
      "Immersive experience, quiet mode, CMS and administration. Ownership and engagement scope unresolved.",
    people: [],
    aliases: [],
    technologies: ["Row-level security"],
    work: ["Immersive experience, quiet mode and content administration"],
    outcome: "Work reported. Live status and ownership unresolved.",
    status: "reported",
    evidence: "Confirm role and permission before any public use.",
    reportedRole: "Scope unconfirmed",
    capabilities: ["web"],
  },
  {
    id: "treewallet",
    name: "TreeWallet",
    publication: "held",
    sourceLines: [697],
    scope:
      "Planting verification and partner redemption proposal. Ownership and legal terms unresolved. No launch.",
    people: ["zaira", "aneeb"],
    aliases: [],
    technologies: ["Android"],
    work: ["Verification review and partner redemption proposal"],
    outcome: null,
    status: "planned",
    evidence: "Pre-launch; no live credit issuance claimed.",
    reportedRole: "Proposed workflow design",
    capabilities: ["mobile"],
  },
  {
    id: "breakthrough-pulse",
    name: "Breakthrough Pulse website",
    publication: "studio",
    sourceLines: [707],
    people: ["aneeb", "madiha"],
    aliases: [],
    status: "reported",
    evidence: "studio",
  },
  {
    id: "execution-os",
    name: "Execution OS / Kept",
    publication: "held",
    sourceLines: [716],
    scope: "Historical delivery context only. Relationship unconfirmed.",
    people: [],
    aliases: [],
    technologies: [],
    work: [],
    outcome: null,
    status: "historical",
    evidence: "Confirm role and permission before any public use.",
  },
  {
    id: "saas-ia-sport",
    name: "SaaS IA Sport",
    publication: "held",
    sourceLines: [726],
    scope: "Title only.",
    people: ["fizza"],
    aliases: [],
    technologies: [],
    work: [],
    outcome: null,
    status: "reported",
    evidence: "Reported January 2026; scope to verify.",
  },
  {
    id: "foodkarma",
    name: "FoodKarma",
    publication: "held",
    sourceLines: [732],
    scope: "Historical CV reference only.",
    people: ["fizza"],
    aliases: [],
    technologies: [],
    work: [],
    outcome: null,
    status: "unknown",
    evidence: "Details not recovered.",
  },
  {
    id: "travelsmeet",
    name: "Travelsmeet",
    publication: "held",
    sourceLines: [738],
    scope: "Historical CV reference only.",
    people: ["fizza"],
    aliases: [],
    technologies: [],
    work: [],
    outcome: null,
    status: "unknown",
    evidence: "Details not recovered.",
  },
  {
    id: "minio",
    name: "MinIO",
    publication: "reference",
    sourceLines: [744],
    scope: "Historical name only. Scope and role absent.",
    people: ["zaira"],
    aliases: [],
    technologies: [],
    work: [],
    outcome: null,
    status: "unknown",
    evidence: "Scope and role unknown.",
  },
  {
    id: "evidero",
    name: "Evidero",
    publication: "reference",
    sourceLines: [750],
    scope:
      "Search research proposed. Relationship to EU compliance unconfirmed.",
    people: ["madiha", "zaira", "fizza", "aleena"],
    aliases: [],
    technologies: [],
    work: [
      "Search research proposed. Relationship to EU compliance unconfirmed.",
    ],
    outcome: null,
    status: "reported",
    evidence: "The actual work is to verify.",
    capabilities: ["seo"],
  },
  {
    id: "campaign-design",
    name: "Campaign design",
    publication: "out-of-scope",
    sourceLines: [768],
    scope: "Non-software work. No corporate attribution.",
    people: [],
    aliases: [],
    technologies: [],
    work: [],
    outcome: null,
    status: "unknown",
    evidence: "out-of-scope",
  },
  {
    id: "clearance",
    name: "Clearance AI",
    publication: "reference",
    sourceLines: [],
    scope: "AI clearance automation platform.",
    people: ["najiullah"],
    aliases: [],
    technologies: [],
    work: ["AI pipeline", "Compliance paths", "Release hardening"],
    outcome: null,
    status: "unknown",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
  },
  {
    id: "third-app",
    name: "ThirdApp",
    publication: "reference",
    sourceLines: [],
    scope: "Privacy-focused safety app, mobile and backend.",
    people: ["mehak"],
    aliases: [],
    technologies: [],
    work: ["Mobile product", "Secure records and export"],
    outcome: null,
    status: "unknown",
    evidence: "Repository-only record. No named person recovered.",
    capabilities: ["mobile"],
  },
  {
    id: "jovy",
    name: "Jovy",
    publication: "held",
    sourceLines: [],
    scope: "Wedding planning platform.",
    people: [],
    aliases: [],
    technologies: [],
    work: ["Web app on Railway"],
    outcome: null,
    status: "unknown",
    evidence: "Repository-only record. No named person recovered.",
  },
  {
    id: "noti",
    name: "Noti",
    publication: "reference",
    sourceLines: [],
    scope: "Blockchain monitoring and trading.",
    people: ["zaira", "aneeb"],
    aliases: [],
    technologies: [],
    work: ["Telegram bot", "Chain monitoring and trading"],
    outcome: null,
    status: "reported",
    evidence: "Repository-only record. Attribution is candidate-level.",
  },
  {
    id: "nexacare",
    name: "NexaCare Tech",
    publication: "reference",
    sourceLines: [],
    scope: "Healthcare backend, AI assistants and data platform.",
    people: ["mehak"],
    aliases: [],
    technologies: [],
    work: [
      "AWS and Node.js backend",
      "PostgreSQL data platform",
      "AI assistants",
    ],
    outcome: null,
    status: "unknown",
    evidence: "Repository-only record. No named person recovered.",
    capabilities: ["ai"],
  },
  {
    id: "leaguesgg",
    name: "LeaguesGG",
    publication: "held",
    sourceLines: [],
    scope: "Tournament algorithms, real-time data and gaming APIs.",
    people: ["mehak"],
    aliases: [],
    technologies: [],
    work: ["Tournament algorithms", "WebSocket real-time data"],
    outcome: null,
    status: "historical",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
  },
  {
    id: "undercover-agent",
    name: "My Undercover Agent",
    publication: "held",
    sourceLines: [],
    scope: "Mobile app with SSO, payments, chat and admin.",
    people: ["mehak"],
    aliases: [],
    technologies: [],
    work: ["Mobile app", "SSO and payments", "Chat and admin"],
    outcome: null,
    status: "historical",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
    capabilities: ["integrations", "mobile"],
  },
  {
    id: "wewash",
    name: "WeWash",
    publication: "held",
    sourceLines: [],
    scope: "Laundry platform with Stripe, mobile APIs and AWS.",
    people: ["mehak"],
    aliases: [],
    technologies: ["Stripe"],
    work: ["Stripe payments", "Mobile APIs", "AWS infrastructure"],
    outcome: null,
    status: "historical",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
    capabilities: ["mobile", "integrations"],
  },
  {
    id: "plena",
    name: "Plena",
    publication: "held",
    sourceLines: [],
    scope: "Finance RPA and document automation.",
    people: ["mehak"],
    aliases: [],
    technologies: [],
    work: ["RPA workflows", "Document automation"],
    outcome: null,
    status: "historical",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
  },
  {
    id: "blocksentry",
    name: "BlockSentry",
    publication: "held",
    sourceLines: [],
    scope: "Blockchain transaction monitoring.",
    people: ["mehak"],
    aliases: [],
    technologies: [],
    work: ["Transaction monitoring"],
    outcome: null,
    status: "historical",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
  },
  {
    id: "cloudflight",
    name: "CloudFlight",
    publication: "held",
    sourceLines: [],
    scope: "Cloud engineering.",
    people: ["mehak"],
    aliases: [],
    technologies: [],
    work: ["Cloud engineering"],
    outcome: null,
    status: "historical",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
    capabilities: ["cloud"],
  },
  {
    id: "cosell",
    name: "Cosell",
    publication: "held",
    sourceLines: [],
    scope: "Ecommerce operations on a mature Rails ecosystem.",
    people: ["mehak"],
    aliases: [],
    technologies: ["Ruby on Rails"],
    work: ["Ecommerce operations", "App stack support"],
    outcome: null,
    status: "reported",
    evidence: "Repository-only record. Attribution is candidate-level.",
  },
  {
    id: "no-code-migration",
    name: "No-code production migration",
    publication: "held",
    sourceLines: [],
    scope: "React and Node stabilisation.",
    people: ["fizza", "hassan"],
    aliases: [],
    technologies: ["React", "Node.js"],
    work: ["React and Node stabilisation"],
    outcome: null,
    status: "historical",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
    capabilities: ["web"],
  },
  {
    id: "social-automation",
    name: "Social media automation",
    publication: "held",
    sourceLines: [],
    scope: "Automation built on LangGraph, LangChain and Langflow.",
    people: ["mehak"],
    aliases: [],
    technologies: ["LangGraph"],
    work: ["LangGraph and LangChain workflows", "Langflow orchestration"],
    outcome: null,
    status: "unknown",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
    capabilities: ["agents"],
  },
  {
    id: "trip-planner",
    name: "AI trip planner",
    publication: "held",
    sourceLines: [],
    scope: "AI application fixes.",
    people: ["mehak"],
    aliases: [],
    technologies: [],
    work: ["AI application fixes"],
    outcome: null,
    status: "unknown",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
    capabilities: ["ai"],
  },
  {
    id: "payment-integration",
    name: "Payment integration platform",
    publication: "held",
    sourceLines: [],
    scope: "Cloudflare Workers, Stripe and APIs.",
    people: ["aneeb"],
    aliases: [],
    technologies: ["Cloudflare Workers", "Stripe"],
    work: ["Cloudflare Workers", "Stripe integration"],
    outcome: null,
    status: "historical",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
    capabilities: ["integrations"],
  },
  {
    id: "indoorgis",
    name: "IndoorGIS",
    publication: "held",
    sourceLines: [],
    scope: "Navigation and asset management across a real building.",
    people: [],
    aliases: [],
    technologies: [],
    work: ["Indoor navigation", "Asset management"],
    outcome: null,
    status: "unknown",
    evidence: "Repository-only record. No named person recovered.",
  },
  {
    id: "cutlio",
    name: "Cutlio",
    publication: "held",
    sourceLines: [],
    scope: "Feature development and platform support.",
    people: [],
    aliases: [],
    technologies: [],
    work: ["Frontend and serverless backend"],
    outcome: null,
    status: "unknown",
    evidence: "Repository-only record. No named person recovered.",
  },
  {
    id: "uvel",
    name: "UVEL",
    publication: "held",
    sourceLines: [],
    scope: "Ride-sharing product delivered milestone by milestone.",
    people: [],
    aliases: [],
    technologies: [],
    work: ["Milestone delivery"],
    outcome: null,
    status: "unknown",
    evidence: "Repository-only record. No named person recovered.",
  },
  {
    id: "wayne-engagement",
    name: "Wayne Scholar platforms",
    publication: "held",
    sourceLines: [],
    scope: "Multi-product delivery across six products.",
    people: [],
    aliases: [],
    technologies: [],
    work: [
      "CounselOS",
      "BlueSky",
      "CattleVerify",
      "PilotLedger",
      "SignalFoundry",
      "Verity",
    ],
    outcome: null,
    status: "unknown",
    evidence:
      "Repository-only record. Confirm role and permission before any public use.",
  },
];
// Only this server module can traverse from a held engagement to a public example.
// Studio records use the same facts as the product and case pages.
export const projectRegister: ProjectRecord[] = records.map((record) => {
  if (record.publication === "studio") {
    const { scope, work, outcome, technologies, capabilities } = getProject(
      record.id
    );
    return { ...record, scope, work, outcome, technologies, capabilities };
  }
  const capabilities =
    record.capabilities ??
    (record.example ? getProject(record.example).capabilities : []);
  return { ...record, capabilities };
});

/* ── Cross-links ── */

export function personById(id: string): RegisterPerson | undefined {
  return peopleRegister.find((person) => person.id === id);
}

export function productByRegisterSlug(
  slug: string
): RegisterProduct | undefined {
  return productRegister.find((product) => product.slug === slug);
}

export function offersForPerson(id: string): CatalogOffer[] {
  return catalog.filter((offer) => offer.personId === id);
}

export function productsForPerson(id: string): RegisterProduct[] {
  return productRegister.filter((product) => product.ownerIds.includes(id));
}

export function projectsForPerson(id: string): ProjectRecord[] {
  return projectRegister.filter((project) => project.people.includes(id));
}

export function peopleForProduct(slug: string): RegisterPerson[] {
  return peopleRegister.filter((person) => person.productIds.includes(slug));
}

export function offerById(id: string): CatalogOffer | undefined {
  return catalog.find((offer) => offer.id === id);
}
