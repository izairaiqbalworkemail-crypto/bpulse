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
  | "internal"
  | "client-associated"
  | "company-asset"
  | "historical";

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
    state: "Active engineering. Production cleanup reported; further local intelligence work not released.",
    status: "reported",
    url: "https://relay.bpulse.dev",
    ownerIds: ["aneeb"],
    projectIds: [],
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
    state: "Desktop delivery reported. A pull request is open; merge and release not confirmed.",
    status: "reported",
    ownerIds: ["aneeb"],
    projectIds: [],
    notClaimed: ["We do not claim a merged release or broad device certification."],
  },
  {
    id: "P03",
    slug: "studio",
    name: "Studio",
    ownership: "internal",
    purpose: "Content research and demand creation.",
    state: "The relationship to Clipdesk needs clarification; a separate release is unknown.",
    status: "unknown",
    ownerIds: [],
    projectIds: [],
    notClaimed: ["We do not claim an independent codebase or a separate release."],
  },
  {
    id: "P04",
    slug: "mythos",
    name: "Mythos Archive",
    ownership: "client-associated",
    purpose: "Mythology exploration and discovery.",
    state: "Engineering closure work; real-store launch gates unresolved.",
    status: "reported",
    ownerIds: ["fizza", "aleena"],
    projectIds: ["mythos-archive"],
    notClaimed: ["We do not claim the store launch is certified."],
  },
  {
    id: "P05",
    slug: "dream-catcher",
    name: "Dream Catcher",
    ownership: "client-associated",
    purpose: "Sanctuary-first immersive digital experience.",
    state: "Immersive 2.0, CMS and admin work reported; live status not verified.",
    status: "reported",
    ownerIds: [],
    projectIds: [],
    notClaimed: ["We do not claim a verified live status."],
  },
  {
    id: "P06",
    slug: "treewallet",
    name: "TreeWallet",
    ownership: "internal",
    purpose: "Reward verified tree planting in Lahore.",
    state: "Pre-launch and waitlist. Android first. No live credit issuance claimed.",
    status: "planned",
    ownerIds: ["zaira"],
    projectIds: ["treewallet"],
    notClaimed: ["It is not a bank, an offset product or a live rewards program."],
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
    projectIds: [],
    notClaimed: [],
  },
  {
    id: "P08",
    slug: "execution-os",
    name: "Execution OS",
    ownership: "historical",
    purpose: "Team execution and operating workflows.",
    state: "September historical engineering context; current product status unknown.",
    status: "historical",
    ownerIds: [],
    projectIds: [],
    notClaimed: ["We do not claim it is a current product."],
  },
];

/* ── People register ── */

export type PersonStatus =
  | "core"
  | "independent"
  | "proposed"
  | "candidate"
  | "historical";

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
    projectIds: ["sully", "deepidv", "myusta", "boolerize", "ai-knowledge-platform"],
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
      "fullscript",
      "sully",
      "sba-504",
      "mythos-archive",
      "wearmeout",
      "boolerize",
      "magaloop",
      "olx-dubizzle",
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
    productIds: ["treewallet"],
    projectIds: ["sully", "myusta", "evidero", "minio", "treewallet"],
    offerIds: ["Z1", "Z2", "Z3"],
    note: "Spelling and identity to confirm.",
  },
  {
    id: "mehak",
    name: "Mehak Seedat",
    title: "Solution Architect",
    lane: "Compliance workflows, specifications, system design.",
    status: "core",
    registerStatus: "reported",
    specialistId: "mehak",
    productIds: [],
    projectIds: ["deepidv", "fullscript"],
    offerIds: [],
    note: "",
  },
  {
    id: "hassan",
    name: "Hassan Saulat",
    title: "DevOps Engineer",
    lane: "AWS, Docker, Terraform, Kubernetes, CI and release.",
    status: "core",
    registerStatus: "reported",
    specialistId: "hassan",
    productIds: [],
    projectIds: ["sully", "deepidv", "fullscript", "olx-dubizzle"],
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
    projectIds: ["evidero", "mythos-archive", "wearmeout"],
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
    projectIds: ["mythos-archive", "wearmeout", "european-compliance-saas"],
    offerIds: [],
    note: "",
  },
  {
    id: "najiullah",
    name: "NajiUllah",
    title: "AI / ML Expert",
    lane: "Retrieval, models, evaluation and model operations.",
    status: "core",
    registerStatus: "reported",
    specialistId: "najiullah",
    productIds: [],
    projectIds: ["sully", "deepidv", "mythos-archive"],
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
    title: "A custom AI-powered application, intelligent agent or SaaS integration",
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

export type ProjectRecord = {
  id: string;
  name: string;
  scope: string;
  people: string[];
  /** What the record does not support. */
  evidence: string;
  status: RegisterStatus;
};

/**
 * Attribution is candidate-level: it is not a claim of exclusive ownership or
 * of an employer relationship. Each entry says what the record does not
 * support.
 */
export const projectRegister: ProjectRecord[] = [
  {
    id: "fullscript",
    name: "Fullscript",
    scope: "Enterprise healthcare SaaS.",
    people: ["fizza", "mehak", "hassan"],
    evidence: "Attribution is candidate-level; the employer relationship is not confirmed.",
    status: "reported",
  },
  {
    id: "sully",
    name: "Sully.ai",
    scope: "Patient dashboard, data migration and healthcare workflows.",
    people: ["aneeb", "fizza", "zaira", "hassan", "najiullah"],
    evidence: "Module-level attribution required; no compliance certification is claimed.",
    status: "reported",
  },
  {
    id: "sba-504",
    name: "SBA 504 Loan Hub",
    scope: "Lead-generation website.",
    people: ["fizza"],
    evidence: "A historical fee is recorded for April to August 2026; publication permission to verify.",
    status: "reported",
  },
  {
    id: "saudi-ai-commerce",
    name: "Saudi AI-commerce",
    scope: "AI commerce client contract.",
    people: ["fizza"],
    evidence: "The relationship to WearMeOut.ai is not confirmed.",
    status: "reported",
  },
  {
    id: "mythos-archive",
    name: "Mythos Archive",
    scope: "Mobile mythology discovery app with subscriptions.",
    people: ["fizza", "aleena", "madiha", "najiullah"],
    evidence: "Store launch gates unresolved.",
    status: "reported",
  },
  {
    id: "deepidv",
    name: "DeepIDV",
    scope: "Identity verification with configurable workflows.",
    people: ["aneeb", "zaira", "mehak", "najiullah", "hassan"],
    evidence: "Attribution to verify.",
    status: "reported",
  },
  {
    id: "myusta",
    name: "myUsta",
    scope: "AI matching and booking marketplace.",
    people: ["aneeb", "zaira"],
    evidence: "Attribution is candidate-level.",
    status: "reported",
  },
  {
    id: "wearmeout",
    name: "WearMeOut.ai",
    scope: "AI custom t-shirt platform.",
    people: ["fizza", "aleena", "madiha"],
    evidence: "The scope of each person's part is to verify.",
    status: "reported",
  },
  {
    id: "boolerize",
    name: "Boolerize",
    scope: "AI boolean search extension.",
    people: ["aneeb", "fizza"],
    evidence: "Shared attribution to resolve.",
    status: "reported",
  },
  {
    id: "magaloop",
    name: "Magaloop",
    scope: "B2B trading platform.",
    people: ["fizza"],
    evidence: "Conversion metrics are not publishable without evidence.",
    status: "reported",
  },
  {
    id: "european-compliance-saas",
    name: "European compliance SaaS",
    scope: "Compliance workflow SaaS.",
    people: ["aleena", "zaira"],
    evidence: "The relationship to Evidero is not confirmed.",
    status: "reported",
  },
  {
    id: "evidero",
    name: "Evidero",
    scope: "B2B compliance platform.",
    people: ["madiha", "zaira", "aleena"],
    evidence: "The actual work is to verify.",
    status: "reported",
  },
  {
    id: "minio",
    name: "MinIO",
    scope: "Historical portfolio name.",
    people: ["zaira"],
    evidence: "Scope and role unknown.",
    status: "unknown",
  },
  {
    id: "olx-dubizzle",
    name: "OLX and dubizzle",
    scope: "Marketplace and logistics work.",
    people: ["fizza", "hassan"],
    evidence: "An employment record; the infrastructure attribution is a candidate.",
    status: "reported",
  },
  {
    id: "agentic-content-workflow",
    name: "Agentic content workflow",
    scope: "Multi-persona content workflow.",
    people: ["aneeb"],
    evidence: "A historical contract.",
    status: "reported",
  },
  {
    id: "ai-knowledge-platform",
    name: "AI Knowledge Platform",
    scope: "Roadmap, data models and moderation.",
    people: ["aneeb"],
    evidence: "An architecture sprint.",
    status: "reported",
  },
  {
    id: "prop-kay",
    name: "PROP KAY",
    scope: "Property management SaaS.",
    people: ["fizza"],
    evidence: "The contract started in November 2025; current status to verify.",
    status: "reported",
  },
  {
    id: "treewallet",
    name: "TreeWallet",
    scope: "Reward verified tree planting in Lahore.",
    people: ["zaira"],
    evidence: "Pre-launch; no live credit issuance claimed.",
    status: "planned",
  },
  {
    id: "foodkarma",
    name: "FoodKarma",
    scope: "Food delivery and cafe presence platform.",
    people: ["fizza"],
    evidence: "Details not recovered.",
    status: "unknown",
  },
  {
    id: "travelsmeet",
    name: "Travelsmeet",
    scope: "CV portfolio alternative.",
    people: ["fizza"],
    evidence: "Details not recovered.",
    status: "unknown",
  },
  {
    id: "dubizzle-motors",
    name: "Dubizzle Motors migration",
    scope: "Motors platform migration.",
    people: ["fizza"],
    evidence: "Details not recovered.",
    status: "unknown",
  },
  {
    id: "seniors-at-home",
    name: "Seniors at Home",
    scope: "Active contract name.",
    people: ["fizza"],
    evidence: "Scope and current status unknown.",
    status: "unknown",
  },
  {
    id: "community-transport",
    name: "Community Transport",
    scope: "Active contract name.",
    people: ["fizza"],
    evidence: "Scope and current status unknown.",
    status: "unknown",
  },
  {
    id: "saas-ia-sport",
    name: "SaaS IA Sport",
    scope: "SaaS contract.",
    people: ["fizza"],
    evidence: "Reported January 2026; scope to verify.",
    status: "reported",
  },
  {
    id: "multivendor-gis",
    name: "Multivendor GIS",
    scope: "GIS contract.",
    people: ["fizza"],
    evidence: "Reported October 2025; scope to verify.",
    status: "reported",
  },
  {
    id: "indoorgis",
    name: "IndoorGIS",
    scope: "Navigation and asset management across a real building.",
    people: [],
    evidence: "No named person recovered.",
    status: "unknown",
  },
  {
    id: "nexacare",
    name: "NexaCareTech",
    scope: "Home care platform.",
    people: [],
    evidence: "No named person recovered.",
    status: "unknown",
  },
  {
    id: "cutlio",
    name: "Cutlio",
    scope: "Feature development and platform support.",
    people: [],
    evidence: "No named person recovered.",
    status: "unknown",
  },
  {
    id: "cosell",
    name: "Cosell",
    scope: "Ecommerce operations on a mature Rails ecosystem.",
    people: ["mehak"],
    evidence: "Attribution is candidate-level.",
    status: "reported",
  },
  {
    id: "third-app",
    name: "Third App",
    scope: "Privacy-first mobile app for documenting incidents.",
    people: [],
    evidence: "No named person recovered.",
    status: "unknown",
  },
  {
    id: "jovy",
    name: "Jovy",
    scope: "Wedding planning platform.",
    people: [],
    evidence: "No named person recovered.",
    status: "unknown",
  },
  {
    id: "noti",
    name: "Noti.io",
    scope: "Telegram trading bot on live chains.",
    people: ["aneeb"],
    evidence: "Attribution is candidate-level.",
    status: "reported",
  },
  {
    id: "logistics",
    name: "Logistics platform",
    scope: "Logistics platform with payments and backend architecture.",
    people: [],
    evidence: "A disputed engagement; not described publicly.",
    status: "unknown",
  },
  {
    id: "uvel",
    name: "UVEL",
    scope: "Ride-sharing product delivered milestone by milestone.",
    people: [],
    evidence: "No named person recovered.",
    status: "unknown",
  },
];

/* ── Cross-links ── */

export function personById(id: string): RegisterPerson | undefined {
  return peopleRegister.find((person) => person.id === id);
}

export function productByRegisterSlug(slug: string): RegisterProduct | undefined {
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