/**
 * The project register.
 *
 * Every project the studio has worked on, in one place: the published lots,
 * the studio's own products, the wider client register and the private
 * engagements. The landing page and /work both read this, so a project is
 * listed once and linked everywhere.
 *
 * Source: the Breakthrough Pulse project directory (23 Dec 2026). A project
 * with no published address says so rather than carrying a link to somewhere
 * else. A project with no recovered image falls back to its cover art.
 * Nothing here is invented, and where the directory could not confirm a
 * status the entry says "Not recovered" instead of guessing.
 *
 * Attribution is reported individual experience. It is not a claim of
 * exclusive ownership, and it is not a claim of an employer relationship.
 */

export type ProjectStatus =
  | "live"
  | "shipped"
  | "ongoing"
  | "planned"
  | "historical"
  | "unknown";

export const projectStatusLabel: Record<ProjectStatus, string> = {
  live: "Live",
  shipped: "Shipped",
  ongoing: "Ongoing",
  planned: "Planned",
  historical: "Historical",
  unknown: "Not recovered",
};

export type ProjectLink = { label: string; href: string };

export type ProjectEntry = {
  id: string;
  name: string;
  scope: string;
  status: ProjectStatus;
  /** Every real address. Empty when none is published. */
  urls: ProjectLink[];
  /** Specialist ids from the published bench. */
  people: string[];
  /** Who else was in the room. */
  collaborators: string[];
  /** More of the work we did. */
  work: string[];
  /** A real image under /projects, where one was recovered. */
  image?: string;
  /** How the image sits in its frame. Logos are contained, shots are covered. */
  imageFit?: "cover" | "contain";
  /** The published lot, where this project is one of the nine. */
  lotSlug?: string;
};

export const projects: ProjectEntry[] = [
  /* ── The nine published lots ── */
  {
    id: "deepidv",
    name: "DeepIDV",
    scope: "Identity verification, APIs, SDK and compliance workflows.",
    status: "historical",
    urls: [{ label: "deepidv.com", href: "https://deepidv.com" }],
    people: ["aneeb", "fizza", "zaira", "mehak", "najiullah", "hassan"],
    collaborators: ["DeepIDV engineering team"],
    work: [
      "Agentic compliance workflows",
      "AWS ownership for the verification estate",
      "n8n automation between the verification steps",
      "Shopify integrations",
    ],
    image: "/projects/deepidv.png",
    imageFit: "cover",
    lotSlug: "deepidv",
  },
  {
    id: "sully",
    name: "Sully AI",
    scope: "AI healthcare, patient dashboards and healthcare integrations.",
    status: "historical",
    urls: [{ label: "sully.ai", href: "https://sully.ai" }],
    people: ["aneeb", "fizza", "zaira", "najiullah", "hassan"],
    collaborators: ["Sully AI clinical and product team"],
    work: [
      "Patient dashboards",
      "Node.js services and healthcare integrations",
      "Infrastructure for the clinical estate",
      "Model fine-tuning for the clinical agents",
    ],
    image: "/projects/sully.png",
    imageFit: "cover",
    lotSlug: "sully",
  },
  {
    id: "myusta",
    name: "MyUsta",
    scope: "Services marketplace with booking, AI search and integrations.",
    status: "historical",
    urls: [{ label: "app.myusta.al", href: "https://app.myusta.al" }],
    people: ["aneeb", "zaira"],
    collaborators: ["MyUsta founders"],
    work: ["Two-sided marketplace matching", "Booking flow", "Albania-wide launch"],
    image: "/projects/myusta.png",
    imageFit: "cover",
    lotSlug: "myusta",
  },
  {
    id: "wearmeout",
    name: "WearMeOut AI",
    scope: "AI custom t-shirt commerce and product engineering.",
    status: "historical",
    urls: [
      { label: "wearmeout-frontend.onrender.com", href: "https://wearmeout-frontend.onrender.com/" },
    ],
    people: ["fizza", "aleena", "madiha"],
    collaborators: ["WearMeOut AI"],
    work: ["React and Firebase frontend", "Production readiness pass", "Growth research"],
    image: "/projects/wearmeout.jpg",
    imageFit: "contain",
    lotSlug: "wearmeout",
  },
  {
    id: "mythos-archive",
    name: "Mythos Archive",
    scope: "Mythology discovery app with subscriptions.",
    status: "shipped",
    urls: [{ label: "mythosarchive.org", href: "https://www.mythosarchive.org/" }],
    people: ["fizza", "aleena", "madiha", "najiullah"],
    collaborators: ["Robby Struthers"],
    work: [
      "React Native, Expo, Supabase and RevenueCat",
      "AI storytelling grounded in verified sources",
      "Source attribution and audit pass",
      "App store optimisation research",
    ],
    image: "/projects/mythos-archive.png",
    imageFit: "cover",
    lotSlug: "mythos-archive",
  },
  {
    id: "sba504",
    name: "SBA 504 Loan Hub",
    scope: "Financial lead-generation website.",
    status: "historical",
    urls: [{ label: "sba504loanhub.com", href: "https://sba504loanhub.com" }],
    people: ["fizza"],
    collaborators: ["SBA 504 Loan Hub"],
    work: ["Technical SEO", "Lead capture", "Ownership handover"],
    image: "/projects/sba504.png",
    imageFit: "contain",
    lotSlug: "sba504",
  },
  {
    id: "clearance",
    name: "Clearance AI",
    scope: "AI clearance automation platform.",
    status: "shipped",
    urls: [{ label: "clearance.ai", href: "https://clearance.ai" }],
    people: ["najiullah"],
    collaborators: ["Clearance AI"],
    work: ["AI pipeline", "Compliance paths", "Release hardening"],
    lotSlug: "clearance",
  },
  {
    id: "evidero",
    name: "Evidero",
    scope: "Compliance SaaS and organic discovery.",
    status: "historical",
    urls: [{ label: "evidero.io", href: "https://evidero.io" }],
    people: ["fizza", "aleena", "zaira", "madiha"],
    collaborators: ["Evidero"],
    work: ["Evidence management", "User workflows", "Search and discovery research"],
    lotSlug: "evidero",
  },
  {
    id: "fullscript",
    name: "Fullscript",
    scope: "Healthcare SaaS, catalog, checkout and GraphQL.",
    status: "historical",
    urls: [{ label: "fullscript.com", href: "https://fullscript.com" }],
    people: ["fizza", "zaira", "mehak", "hassan"],
    collaborators: ["Fullscript"],
    work: ["Supplement catalog and checkout", "Cypress coverage", "React and Rails workflows"],
    lotSlug: "fullscript",
  },

  /* ── Products and major engagements ── */
  {
    id: "relay",
    name: "Relay",
    scope: "AI growth OS: CRM, acquisition and agentic research.",
    status: "live",
    urls: [{ label: "relay.bpulse.dev", href: "https://relay.bpulse.dev" }],
    people: ["aneeb", "madiha"],
    collaborators: ["Breakthrough Pulse"],
    work: ["Acquisition system of record", "Lead ownership and follow-up", "Intelligence core"],
    image: "/projects/relay.png",
    imageFit: "cover",
  },
  {
    id: "clipdesk",
    name: "Clipdesk",
    scope: "Creator OS: local AI, research, scripts, recording and editing.",
    status: "ongoing",
    urls: [],
    people: ["aneeb"],
    collaborators: ["Breakthrough Pulse"],
    work: ["Research pipeline", "Director home", "Desktop build"],
  },
  {
    id: "dream-catcher",
    name: "Dream Catcher",
    scope: "Immersive sanctuary with a CMS and administration.",
    status: "unknown",
    urls: [{ label: "struthersstudio.com", href: "https://struthersstudio.com/" }],
    people: [],
    collaborators: ["Struthers Studio"],
    work: ["Immersive experience", "CMS and admin"],
  },
  {
    id: "treewallet",
    name: "TreeWallet",
    scope: "AI-verified tree planting with merchant rewards on Android.",
    status: "planned",
    urls: [],
    people: ["aneeb", "zaira"],
    collaborators: ["Breakthrough Pulse"],
    work: ["Android first", "Photo verification", "Waitlist before earning opens"],
  },
  {
    id: "studio",
    name: "Studio",
    scope: "Content research, audience intelligence and demand creation.",
    status: "unknown",
    urls: [],
    people: ["aneeb"],
    collaborators: ["Breakthrough Pulse"],
    work: ["Content research", "Audience intelligence"],
  },
  {
    id: "breakthrough-pulse",
    name: "Breakthrough Pulse website",
    scope: "Brand, portfolio and research publishing.",
    status: "ongoing",
    urls: [{ label: "bpulse-five.vercel.app", href: "https://bpulse-five.vercel.app/" }],
    people: ["aneeb", "madiha"],
    collaborators: ["Breakthrough Pulse"],
    work: ["Brand system", "Portfolio and research publishing"],
  },

  /* ── The wider client register ── */
  {
    id: "dubizzle",
    name: "Dubizzle",
    scope: "Delivery support across a large classifieds marketplace.",
    status: "historical",
    urls: [{ label: "dubizzle.com", href: "https://www.dubizzle.com" }],
    people: ["zaira", "hassan", "fizza"],
    collaborators: ["Dubizzle engineering"],
    work: ["Marketplace delivery support", "Production health under load"],
  },
  {
    id: "third-app",
    name: "ThirdApp",
    scope: "Privacy-focused safety app, mobile and backend.",
    status: "historical",
    urls: [{ label: "thirdapp.co", href: "https://www.thirdapp.co/" }],
    people: ["mehak"],
    collaborators: ["ThirdApp"],
    work: ["Mobile product", "Secure records and export"],
    image: "/projects/third-app.png",
    imageFit: "cover",
  },
  {
    id: "jovy",
    name: "Jovy",
    scope: "Wedding planning platform.",
    status: "shipped",
    urls: [{ label: "hellojovy.ai", href: "https://hellojovy.ai" }],
    people: [],
    collaborators: ["Jovy"],
    work: ["Web app on Railway"],
  },
  {
    id: "boolerize",
    name: "Boolerize",
    scope: "AI Boolean search, Chrome extension and backend search.",
    status: "historical",
    urls: [{ label: "boolerize.com", href: "https://boolerize.com" }],
    people: ["aneeb", "fizza"],
    collaborators: ["Hassan Saulat (related extension engagement)"],
    work: ["Svelte and WXT extension", "Rails and Meilisearch backend"],
    image: "/projects/boolerize.png",
    imageFit: "cover",
  },
  {
    id: "noti",
    name: "Noti",
    scope: "Blockchain monitoring and trading.",
    status: "historical",
    urls: [{ label: "noti.io", href: "https://noti.io/" }],
    people: ["zaira"],
    collaborators: ["Noti"],
    work: ["Telegram bot", "Chain monitoring and trading"],
    image: "/projects/noti.png",
    imageFit: "cover",
  },
  {
    id: "foodkarma",
    name: "FoodKarma",
    scope: "Food commerce platform.",
    status: "historical",
    urls: [{ label: "foodkarma.ae", href: "https://foodkarma.ae" }],
    people: ["fizza"],
    collaborators: ["FoodKarma"],
    work: ["Application engineering"],
  },
  {
    id: "minio",
    name: "MinIO integration",
    scope: "Object storage on the S3-compatible API.",
    status: "historical",
    urls: [{ label: "github.com/minio/minio", href: "https://github.com/minio/minio" }],
    people: ["zaira"],
    collaborators: ["MinIO"],
    work: ["Object storage integration"],
    image: "/projects/minio.png",
    imageFit: "contain",
  },
  {
    id: "olx-mall",
    name: "OLX Mall / Unimog",
    scope: "Logistics, order fulfillment, backend APIs and cloud infrastructure.",
    status: "historical",
    urls: [{ label: "olx.com.pk", href: "https://www.olx.com.pk/" }],
    people: ["aneeb", "fizza", "zaira", "mehak", "hassan"],
    collaborators: ["OLX"],
    work: ["Order fulfillment", "Backend APIs", "Cloud infrastructure"],
  },
  {
    id: "dubizzle-motors",
    name: "Dubizzle Motors",
    scope: "Marketplace modernisation, React Native migration and integrations.",
    status: "historical",
    urls: [{ label: "dubizzle.com", href: "https://dubizzle.com/" }],
    people: ["aneeb", "fizza", "zaira", "mehak"],
    collaborators: ["Dubizzle"],
    work: ["React Native migration", "Marketplace integrations"],
  },
  {
    id: "nexacare",
    name: "NexaCare Tech",
    scope: "Healthcare backend, AI assistants and data platform.",
    status: "ongoing",
    urls: [{ label: "nexacaretech.com", href: "https://nexacaretech.com/" }],
    people: ["mehak"],
    collaborators: ["NexaCare Tech"],
    work: ["AWS and Node.js backend", "PostgreSQL data platform", "AI assistants"],
  },
  {
    id: "magaloop",
    name: "Magaloop",
    scope: "B2B marketplace, order processing and inventory synchronisation.",
    status: "historical",
    urls: [],
    people: ["fizza", "zaira"],
    collaborators: ["Magaloop"],
    work: ["REST and GraphQL order processing", "Inventory synchronisation", "Barcode scanning"],
  },
  {
    id: "leaguesgg",
    name: "LeaguesGG",
    scope: "Tournament algorithms, real-time data and gaming APIs.",
    status: "historical",
    urls: [{ label: "linkedin.com/company/leaguesgg", href: "https://www.linkedin.com/company/leaguesgg/" }],
    people: ["mehak"],
    collaborators: ["LeaguesGG"],
    work: ["Tournament algorithms", "WebSocket real-time data"],
  },
  {
    id: "undercover-agent",
    name: "My Undercover Agent",
    scope: "Mobile app with SSO, payments, chat and admin.",
    status: "historical",
    urls: [
      {
        label: "linkedin.com/company/my-undercover-agent",
        href: "https://www.linkedin.com/company/my-undercover-agent/",
      },
    ],
    people: ["mehak"],
    collaborators: ["My Undercover Agent"],
    work: ["Mobile app", "SSO and payments", "Chat and admin"],
  },
  {
    id: "wewash",
    name: "WeWash",
    scope: "Laundry platform with Stripe, mobile APIs and AWS.",
    status: "historical",
    urls: [],
    people: ["mehak"],
    collaborators: ["WeWash"],
    work: ["Stripe payments", "Mobile APIs", "AWS infrastructure"],
  },
  {
    id: "plena",
    name: "Plena",
    scope: "Finance RPA and document automation.",
    status: "historical",
    urls: [],
    people: ["mehak"],
    collaborators: ["Plena"],
    work: ["RPA workflows", "Document automation"],
  },
  {
    id: "blocksentry",
    name: "BlockSentry",
    scope: "Blockchain transaction monitoring.",
    status: "historical",
    urls: [],
    people: ["mehak"],
    collaborators: ["BlockSentry"],
    work: ["Transaction monitoring"],
  },
  {
    id: "travelsmeet",
    name: "Travelsmeet",
    scope: "Travel platform application engineering.",
    status: "historical",
    urls: [],
    people: ["fizza"],
    collaborators: ["Travelsmeet"],
    work: ["Application engineering"],
  },
  {
    id: "cloudflight",
    name: "CloudFlight",
    scope: "Cloud engineering.",
    status: "historical",
    urls: [],
    people: ["mehak"],
    collaborators: ["CloudFlight"],
    work: ["Cloud engineering"],
  },
  {
    id: "cosell",
    name: "Cosell",
    scope: "Ecommerce operations on a mature Rails ecosystem.",
    status: "historical",
    urls: [],
    people: ["mehak"],
    collaborators: ["Cosell"],
    work: ["Ecommerce operations", "App stack support"],
  },

  /* ── Private and custom engagements ── */
  {
    id: "prop-kay",
    name: "PROP KAY",
    scope: "Property management SaaS with MFA and role-based access.",
    status: "unknown",
    urls: [],
    people: ["fizza"],
    collaborators: ["Evens Michel"],
    work: ["Tenant, landlord and vendor roles", "MFA and RBAC", "React and TypeScript"],
  },
  {
    id: "seniors-at-home",
    name: "Seniors at Home",
    scope: "Senior care software.",
    status: "unknown",
    urls: [],
    people: ["fizza"],
    collaborators: ["Seniors at Home"],
    work: ["Senior care software"],
  },
  {
    id: "community-transport",
    name: "Community Transport",
    scope: "Transportation platform on Next.js and Firebase.",
    status: "unknown",
    urls: [],
    people: ["fizza"],
    collaborators: ["Community Transport"],
    work: ["Next.js frontend", "Firebase backend"],
  },
  {
    id: "saas-ia-sport",
    name: "SaaS IA Sport",
    scope: "Sports SaaS.",
    status: "unknown",
    urls: [],
    people: ["fizza"],
    collaborators: ["IA Sport"],
    work: ["Sports SaaS delivery"],
  },
  {
    id: "multivendor-gis",
    name: "Multivendor GIS",
    scope: "GIS asset management.",
    status: "unknown",
    urls: [],
    people: ["fizza"],
    collaborators: ["Multivendor GIS client"],
    work: ["GIS asset management"],
  },
  {
    id: "saudi-ai-commerce",
    name: "Saudi AI-commerce",
    scope: "AI commerce on Firebase with authentication.",
    status: "historical",
    urls: [],
    people: ["fizza"],
    collaborators: ["Saudi AI-commerce client"],
    work: ["Firebase and authentication", "AI commerce"],
  },
  {
    id: "european-compliance-saas",
    name: "European compliance SaaS",
    scope: "Compliance SaaS recovery with tenant isolation.",
    status: "unknown",
    urls: [],
    people: ["aleena", "zaira", "hassan"],
    collaborators: ["European compliance client"],
    work: ["Supabase and row-level security", "Tenant isolation"],
  },
  {
    id: "ai-chat-blockchain",
    name: "AI chat and blockchain",
    scope: "Real-time chat, AI integration and settlement.",
    status: "historical",
    urls: [],
    people: ["zaira", "hassan"],
    collaborators: ["Private client"],
    work: ["Real-time chat", "AI integration", "Settlement"],
  },
  {
    id: "digital-asset-management",
    name: "Digital asset management",
    scope: "Secure media, CMS and distribution.",
    status: "historical",
    urls: [],
    people: ["fizza", "hassan"],
    collaborators: ["Private client"],
    work: ["Secure media storage", "CMS and distribution"],
  },
  {
    id: "visual-search-engine",
    name: "Visual search engine",
    scope: "Search and interface modernisation.",
    status: "historical",
    urls: [],
    people: ["fizza", "hassan"],
    collaborators: ["Private client"],
    work: ["Search", "Interface modernisation"],
  },
  {
    id: "trading-bot",
    name: "Python trading bot",
    scope: "Trading bot hosted on Railway with background workers.",
    status: "historical",
    urls: [],
    people: ["fizza", "hassan"],
    collaborators: ["Private client"],
    work: ["Railway hosting", "Background workers"],
  },
  {
    id: "avenue-cms",
    name: "Avenue CMS / Yotpo",
    scope: "Rails reviews integration.",
    status: "historical",
    urls: [],
    people: ["fizza", "hassan"],
    collaborators: ["Private client"],
    work: ["Rails reviews integration"],
  },
  {
    id: "no-code-migration",
    name: "No-code production migration",
    scope: "React and Node stabilisation.",
    status: "historical",
    urls: [],
    people: ["fizza", "hassan"],
    collaborators: ["Private client"],
    work: ["React and Node stabilisation"],
  },
  {
    id: "gcp-firebase",
    name: "GCP to Firebase",
    scope: "Cloud and mobile migration.",
    status: "shipped",
    urls: [],
    people: ["zaira"],
    collaborators: ["Private client"],
    work: ["Cloud migration", "Mobile migration"],
  },
  {
    id: "ai-knowledge-platform",
    name: "AI knowledge platform",
    scope: "Architecture, data model and AI routing.",
    status: "historical",
    urls: [],
    people: ["aneeb"],
    collaborators: ["Breakthrough Pulse"],
    work: ["Architecture sprint", "Data models", "Moderation and security"],
  },
  {
    id: "agentic-content-workflow",
    name: "Agentic content and marketing",
    scope: "Multi-persona content workflow on Langflow and Node.js.",
    status: "historical",
    urls: [],
    people: ["aneeb", "mehak"],
    collaborators: ["Breakthrough Pulse"],
    work: ["Langflow workflow", "Multi-persona agents", "Image generation"],
  },
  {
    id: "social-automation",
    name: "Social media automation",
    scope: "Automation built on LangGraph, LangChain and Langflow.",
    status: "shipped",
    urls: [],
    people: ["mehak"],
    collaborators: ["Private client"],
    work: ["LangGraph and LangChain workflows", "Langflow orchestration"],
  },
  {
    id: "trip-planner",
    name: "AI trip planner",
    scope: "AI application fixes.",
    status: "shipped",
    urls: [],
    people: ["mehak"],
    collaborators: ["Private client"],
    work: ["AI application fixes"],
  },
  {
    id: "anyplace-viewer",
    name: "Anyplace Viewer",
    scope: "PDR and indoor positioning.",
    status: "shipped",
    urls: [],
    people: ["mehak"],
    collaborators: ["Aneeb Iqbal (historical association)"],
    work: ["Pedestrian dead reckoning", "Indoor positioning"],
  },
  {
    id: "oidc-authentication",
    name: "OIDC authentication",
    scope: "Next.js, Auth0 and session management.",
    status: "shipped",
    urls: [],
    people: ["mehak"],
    collaborators: ["Aneeb Iqbal (historical association)"],
    work: ["Auth0 integration", "Session management"],
  },
  {
    id: "financial-services-website",
    name: "Financial services website",
    scope: "Headless CMS and technical search.",
    status: "historical",
    urls: [],
    people: ["aneeb"],
    collaborators: ["Private client"],
    work: ["Headless CMS", "Technical search"],
  },
  {
    id: "ecommerce-backend",
    name: "AI e-commerce backend",
    scope: "Firebase, payments and AI integration.",
    status: "historical",
    urls: [],
    people: ["aneeb"],
    collaborators: ["Private client"],
    work: ["Firebase backend", "Payments", "AI integration"],
  },
  {
    id: "web3-trading-tool",
    name: "Web3 trading tool",
    scope: "Next.js, NestJS and SDKs.",
    status: "historical",
    urls: [],
    people: ["aneeb"],
    collaborators: ["Private client"],
    work: ["Next.js frontend", "NestJS services", "SDKs"],
  },
  {
    id: "payment-integration",
    name: "Payment integration platform",
    scope: "Cloudflare Workers, Stripe and APIs.",
    status: "historical",
    urls: [],
    people: ["aneeb"],
    collaborators: ["Private client"],
    work: ["Cloudflare Workers", "Stripe integration"],
  },
  {
    id: "execution-os",
    name: "Kept / Execution OS",
    scope: "Team operations and execution workflows.",
    status: "unknown",
    urls: [],
    people: [],
    collaborators: ["Breakthrough Pulse"],
    work: ["Operating workflows"],
  },

  /* ── Already published, not in the latest directory ── */
  {
    id: "indoorgis",
    name: "IndoorGIS",
    scope: "Navigation and asset management across a real building.",
    status: "unknown",
    urls: [],
    people: [],
    collaborators: [],
    work: ["Indoor navigation", "Asset management"],
  },
  {
    id: "cutlio",
    name: "Cutlio",
    scope: "Feature development and platform support.",
    status: "unknown",
    urls: [],
    people: [],
    collaborators: [],
    work: ["Frontend and serverless backend"],
  },
  {
    id: "logistics",
    name: "Logistics platform",
    scope: "Logistics platform with payments and backend architecture.",
    status: "unknown",
    urls: [],
    people: [],
    collaborators: [],
    work: ["Payments", "Backend architecture"],
  },
  {
    id: "joseph-platforms",
    name: "Joseph Kim platforms",
    scope: "Dual platform engagement including Solana escrow.",
    status: "unknown",
    urls: [],
    people: [],
    collaborators: ["Joseph Kim"],
    work: ["Solana escrow architecture"],
  },
  {
    id: "uvel",
    name: "UVEL",
    scope: "Ride-sharing product delivered milestone by milestone.",
    status: "unknown",
    urls: [],
    people: [],
    collaborators: ["UVEL"],
    work: ["Milestone delivery"],
  },
  {
    id: "wayne-engagement",
    name: "Wayne Scholar platforms",
    scope: "Multi-product delivery across six products.",
    status: "unknown",
    urls: [],
    people: [],
    collaborators: ["Wayne Scholar"],
    work: ["CounselOS", "BlueSky", "CattleVerify", "PilotLedger", "SignalFoundry", "Verity"],
  },
];

const projectMap = new Map(projects.map((project) => [project.id, project]));

export function findProject(id: string): ProjectEntry | undefined {
  return projectMap.get(id);
}

export function getProject(id: string): ProjectEntry {
  const found = projectMap.get(id);
  if (!found) throw new Error(`Unknown project: ${id}`);
  return found;
}

/** The projects that have a published address. */
export function projectsWithUrls(): ProjectEntry[] {
  return projects.filter((project) => project.urls.length > 0);
}

/** The projects that carry a recovered image. */
export function projectsWithImages(): ProjectEntry[] {
  return projects.filter((project) => Boolean(project.image));
}

/** Everyone who collaborated on a project, by id. */
export function collaboratorsOf(id: string): string[] {
  return projectMap.get(id)?.collaborators ?? [];
}

/** Every project a person appears on. */
export function projectsForPerson(personId: string): ProjectEntry[] {
  return projects.filter((project) => project.people.includes(personId));
}