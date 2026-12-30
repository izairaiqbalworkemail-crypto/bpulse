/**
 * The public side of the register. A study describes an engineering pattern.
 * A studio or personal credit requires a separate, explicit contribution.
 * No client, profile export or internal register is imported here.
 */
export type ProjectStatus =
  | "live"
  | "shipped"
  | "ongoing"
  | "planned"
  | "historical"
  | "unknown"
  | "study"
  | "prototype";
export const projectStatusLabel: Record<ProjectStatus, string> = {
  live: "Live",
  shipped: "Delivered",
  ongoing: "In development",
  planned: "Planned",
  historical: "Past work",
  unknown: "Undated",
  study: "Engineering study",
  prototype: "Prototype",
};
export type ProjectLink = { label: string; href: string };
export type Contribution = { personId: string; line: string };
export type ProjectEntry = {
  id: string;
  name: string;
  art: string;
  kind: "practice" | "studio" | "experience";
  featured: boolean;
  walkthrough?: {
    title: string;
    steps: [string, string, string, string];
    note: string;
  };
  scope: string;
  challenge: string;
  work: string[];
  outcome: string;
  flow: string[];
  status: ProjectStatus;
  industry: string;
  platforms: string[];
  technologies: string[];
  capabilities: string[];
  contributions: Contribution[];
  people: string[];
  urls: ProjectLink[];
  collaborators: string[];
  image?: string;
  imageFit?: "cover" | "contain";
  lotSlug: string;
};
type Study = Pick<
  ProjectEntry,
  | "image"
  | "imageFit"
  | "walkthrough"
  | "id"
  | "name"
  | "art"
  | "industry"
  | "platforms"
  | "technologies"
  | "capabilities"
  | "scope"
  | "challenge"
  | "work"
  | "outcome"
  | "flow"
> & { featured?: boolean; urls?: ProjectLink[] };
function study(input: Study): ProjectEntry {
  return {
    ...input,
    featured: input.featured ?? false,
    status: "study",
    kind: "practice",
    lotSlug: input.id,
    people: [],
    contributions: [],
    collaborators: [],
    urls: input.urls ?? [],
  };
}
function studio(
  input: Study,
  status: ProjectStatus,
  contributions: Contribution[] = []
): ProjectEntry {
  return {
    ...study(input),
    kind: "studio",
    status,
    contributions,
    people: contributions.map((c) => c.personId),
  };
}

export const projects: ProjectEntry[] = [
  study({
    id: "deepidv",
    urls: [{ label: "deepidv.com", href: "https://www.deepidv.com/" }],
    image: "/projects/deepidv.png",
    imageFit: "contain",
    name: "DeepIDV",
    art: "identity",
    featured: true,
    industry: "Fintech",
    platforms: ["Web", "SDK", "API"],
    technologies: ["React", "Next.js", "Node.js", "REST"],
    capabilities: ["web", "security", "integrations", "architecture"],
    scope:
      "A visual workflow builder and an embeddable React SDK for identity checks.",
    challenge:
      "A new market can change which checks are required and in what order. Making each change in application code ties the compliance team to the release calendar.",
    walkthrough: {
      title: "From configuration to onboarding",
      steps: [
        "Choose the checks a market requires.",
        "Arrange the checks in the workflow builder.",
        "Reference the configured flow from the host application.",
        "Use verification APIs to perform the selected checks.",
      ],
      note: "A policy change belongs in the builder. The embedding application only needs the integration contract.",
    },
    flow: ["Choose checks", "Configure flow", "Embed SDK", "Run checks"],
    work: [
      "Represent document, biometric and screening checks as separate steps in a visual builder.",
      "Translate the configured flow into requests to verification APIs. Keep the decision logic out of the host page.",
      "Expose the same flow through a React integration so a partner can embed it inside its own onboarding.",
    ],
    outcome:
      "A configurable verification journey with two distinct surfaces, one for the team setting policy and another for the person proving their identity.",
  }),
  study({
    id: "sully",
    image: "/projects/sully.png",
    imageFit: "contain",
    name: "Sully.ai",
    art: "clinical",
    featured: true,
    industry: "Healthcare",
    platforms: ["Web", "API"],
    technologies: [
      "React",
      "Vite",
      "Node.js",
      "Firebase",
      "MongoDB",
      "Mongoose",
    ],
    capabilities: ["web", "integrations", "architecture", "saas"],
    scope:
      "Moving the data layer behind patient dashboards and electronic health record integrations.",
    challenge:
      "A clinician can see one visit in a dashboard while an integration updates its record elsewhere. During a database move both surfaces still need to interpret the same patient and visit.",
    walkthrough: {
      title: "How a visit reaches the dashboard",
      steps: [
        "An electronic health record integration provides visit data.",
        "The API gives the data a consistent structure.",
        "Mongoose maps the visit to a patient document in MongoDB.",
        "The dashboard reads the visit using the same model.",
      ],
      note: "The migration needs to preserve the relationship between a patient and their visits across both storage systems.",
    },
    flow: ["Visit data", "Node.js API", "Patient record", "Clinical view"],
    work: [
      "Map the existing Firebase data to MongoDB documents with Mongoose models.",
      "Connect visit automation and electronic health record integrations through Node.js APIs.",
      "Build patient dashboards and visit tools in React and Vite against the new data layer.",
    ],
    outcome:
      "A shared model for visit data across the dashboard and integration layer. The engineering scope is data migration and clinical tooling.",
  }),
  study({
    id: "olx-mall",
    name: "OLX Mall · Unimog",
    art: "logistics",
    featured: true,
    industry: "Logistics",
    platforms: ["API", "Web"],
    technologies: ["Ruby on Rails", "MySQL", "AWS Lambda", "React", "Next.js"],
    capabilities: ["architecture", "saas", "integrations", "security", "cloud"],
    scope:
      "One package lifecycle across multiple delivery providers, sellers and operations teams.",
    challenge:
      "Two carriers can describe the same delivery stage differently. A delayed pickup event can arrive after an in-transit update. A single status field loses the sequence.",
    walkthrough: {
      title: "What if a pickup arrives late?",
      steps: [
        "A carrier reports a pickup after an in-transit update.",
        "The adapter converts the carrier label to a pickup event.",
        "The current parcel state is already in transit. Moving back to pickup would be a regression.",
        "Keep the parcel in transit and flag the late event for review.",
      ],
      note: "Compare an incoming event with the current state before updating the shipment.",
    },
    flow: ["Carrier event", "Map status", "Check transition", "Update parcel"],
    work: [
      "Adapt each logistics provider’s API to one shipping vocabulary.",
      "Model pickup, transit, exceptions and delivery as explicit transitions. Check the current state before accepting the next event.",
      "Limit each seller and partner to their own portion of the shipment record. Give operations staff a separate view.",
    ],
    outcome:
      "A common shipping interface and an auditable lifecycle that make exceptions visible across providers.",
  }),
  study({
    id: "dubizzle-motors",
    name: "Dubizzle Motors",
    art: "motors",
    featured: true,
    industry: "Automotive",
    platforms: ["iOS", "Android"],
    technologies: ["React Native", "NativeBase", "Node.js"],
    capabilities: ["mobile", "web"],
    scope:
      "Migrating vehicle listings, search and dealer tools to a shared mobile component system.",
    challenge:
      "A price filter on the search screen and a price field in a dealer’s listing editor express the same data. Each platform needs consistent controls as the app evolves.",
    walkthrough: {
      title: "One control, three screens",
      steps: [
        "A shared price control defines how an amount is entered and displayed.",
        "A seller enters a price when creating a listing.",
        "A buyer sets a price range to narrow the results.",
        "A dealer sees the same amount in the inventory view.",
      ],
      note: "The screens share a component library. They can use different layouts on iOS and Android.",
    },
    flow: [
      "Shared controls",
      "Listing editor",
      "Search filters",
      "Dealer view",
    ],
    work: [
      "Move common controls to a NativeBase library used by React Native screens.",
      "Rebuild vehicle listing management and the filters buyers use to narrow their search.",
      "Apply the same component rules to dealer dashboards and real-time analytics.",
    ],
    outcome:
      "Reusable controls across iOS and Android, with one place to maintain the visual rules behind both products.",
  }),
  study({
    id: "fullscript",
    urls: [{ label: "fullscript.com", href: "https://fullscript.com/" }],
    image: "/projects/fullscript.webp",
    imageFit: "contain",
    name: "Fullscript",
    art: "inventory",
    featured: true,
    industry: "Healthcare",
    platforms: ["Web", "API"],
    technologies: [
      "Ruby on Rails",
      "React",
      "GraphQL",
      "PostgreSQL",
      "Node.js",
      "Cypress",
    ],
    capabilities: ["web", "integrations", "devops"],
    scope:
      "Live inventory and regression coverage for a practitioner ordering from a healthcare catalog.",
    challenge:
      "The stock a practitioner saw when opening a product can change before checkout. Inventory updates and the ordering journey need to be tested together.",
    walkthrough: {
      title: "When stock changes during an order",
      steps: [
        "A practitioner narrows the product list.",
        "The detail page displays inventory from GraphQL.",
        "Check the available quantity again before completing the order.",
        "Show the updated quantity if the cart can no longer be fulfilled.",
      ],
      note: "A regression test can change the inventory between viewing a product and checking out.",
    },
    flow: ["Filter catalog", "Product detail", "Check stock", "Checkout"],
    work: [
      "Use GraphQL to bring current inventory into responsive product pages.",
      "Connect advanced catalog filters, account settings and checkout in a consistent journey.",
      "Exercise the ordering path in Cypress so changes to search and detail pages can be checked alongside checkout.",
    ],
    outcome:
      "A catalog with current inventory in the product experience and a repeatable way to catch regressions before release.",
  }),
  study({
    id: "magaloop",
    name: "Magaloop",
    art: "wholesale",
    featured: true,
    industry: "Commerce",
    platforms: ["API", "Web"],
    technologies: [
      "Ruby on Rails",
      "GraphQL",
      "REST",
      "Node.js",
      "NestJS",
      "Next.js",
    ],
    capabilities: ["saas", "architecture", "integrations"],
    scope:
      "A multi-vendor cart with dynamic pricing, inventory sync and order fulfilment.",
    challenge:
      "Wholesale prices depend on the buyer and the order. Work that happens after purchase, such as inventory sync, should not hold up the cart.",
    walkthrough: {
      title: "From cart to fulfilment",
      steps: [
        "Group a buyer’s items by supplier.",
        "Apply each customer’s pricing rules and quantity tiers.",
        "Submit the priced order through the ordering API.",
        "Separate inventory updates and fulfilment into background tasks.",
      ],
      note: "The buyer can see the priced order while the slower fulfilment work runs separately.",
    },
    flow: ["Buyer cart", "Price items", "Place order", "Fulfilment jobs"],
    work: [
      "Resolve prices inside cart management for multi-vendor orders.",
      "Expose ordering through REST and GraphQL endpoints.",
      "Move inventory synchronisation and fulfilment into background jobs and report changes through notifications.",
    ],
    outcome:
      "A pricing and order path that can respond to the buyer while background work continues.",
  }),
  study({
    id: "myusta",
    featured: true,
    urls: [{ label: "app.myusta.al", href: "https://app.myusta.al/" }],
    image: "/projects/myusta.png",
    imageFit: "contain",
    name: "myUsta",
    art: "matching",
    industry: "Marketplace",
    platforms: ["Web", "API"],
    technologies: ["Python", "LangChain", "AWS Lambda"],
    capabilities: ["ai", "cloud", "integrations"],
    scope:
      "Natural-language search and professional matching for a home services marketplace.",
    challenge:
      "A homeowner can describe a leaking sink more easily than they can name a service category. The best match also has to work nearby.",
    flow: ["Job request", "Search intent", "Rank providers", "Book service"],
    work: [
      "Interpret the request through language-model search.",
      "Rank professionals using job type, location and ratings.",
      "Connect recommendations to booking workflows using cloud functions.",
    ],
    outcome:
      "A route from an everyday description to a shortlist and a booking.",
  }),
  study({
    id: "wearmeout",
    featured: true,
    image: "/projects/wearmeout.jpg",
    imageFit: "contain",
    name: "WearMeOut.ai",
    art: "print",
    industry: "Commerce",
    platforms: ["Web", "API"],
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
    ],
    capabilities: ["ai", "web", "integrations", "cloud"],
    scope:
      "Connecting a bilingual storefront to image generation, moderation, payments and print approval.",
    challenge:
      "An image request can fail at a provider or produce something unsuitable for print. A paid order needs a review step before it reaches production.",
    walkthrough: {
      title: "Two checks before production",
      steps: [
        "Screen the prompt before contacting an image service.",
        "Ask a provider for an image. If the request fails, use the fallback.",
        "Assess the returned image separately from the original text.",
        "Keep the order on hold until the artwork passes review.",
      ],
      note: "A suitable prompt can still produce an unsuitable image. Each check belongs on its own side of generation.",
    },
    flow: [
      "Prompt check",
      "Image generation",
      "Image review",
      "Print approval",
    ],
    work: [
      "Connect an existing React interface to identity and order services in Firebase.",
      "Check prompts before generation and the output afterwards. Provide a fallback when a generation service fails.",
      "Combine payment handling with an order queue in Firestore so staff can approve a design before printing.",
    ],
    outcome:
      "An order record that connects the generated image to its payment and the final human decision.",
  }),
  study({
    id: "boolerize",
    urls: [{ label: "boolerize.com", href: "https://www.boolerize.com/" }],
    image: "/projects/boolerize.png",
    imageFit: "contain",
    name: "Boolerize",
    art: "sourcing",
    industry: "Recruitment",
    platforms: ["Browser extension", "API"],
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
    capabilities: ["ai", "web", "integrations", "devops"],
    scope:
      "Boolean query tools, saved searches and notifications in a browser extension.",
    challenge:
      "A recruiter moves between multiple search surfaces. Each presents filters differently, but saving and finding the same search should work consistently.",
    flow: ["Search criteria", "Boolean query", "Save search", "Index results"],
    work: [
      "Capture and synchronise search criteria between the extension and a Rails API.",
      "Separate suggested Boolean queries from saved searches. Limit repeat notifications when the user is already active.",
      "Check search index readiness before asserting results in automated tests.",
    ],
    outcome:
      "One searchable history across browser surfaces, with the query suggestion design kept distinct from release status.",
  }),
  study({
    id: "tenant-isolation",
    name: "Compliance workspace",
    art: "compliance",
    industry: "Compliance",
    platforms: ["Web", "Database"],
    technologies: ["Lovable", "Row-level security"],
    capabilities: ["saas", "security", "architecture"],
    scope:
      "Tenant isolation and administrative controls for a compliance product.",
    challenge:
      "A permissions check in the interface cannot protect evidence if an underlying query can still cross an organisation boundary.",
    flow: ["Signed-in user", "Tenant scope", "Row policy", "Evidence"],
    work: [
      "Review how organisations, users and evidence relate in the existing MVP.",
      "Apply row-level access policies at the data layer.",
      "Provide administration separately from the tenant workspace and document the changes.",
    ],
    outcome:
      "A tenant boundary at the data layer, with a separate administration surface. Regulatory certification is outside this scope.",
  }),
  study({
    id: "knowledge-architecture",
    name: "Knowledge architecture",
    art: "architecture",
    industry: "Publishing",
    platforms: ["Web", "API"],
    technologies: ["OWASP"],
    capabilities: ["architecture", "ai", "security"],
    scope:
      "A discovery sprint for a reference platform with AI-assisted queries.",
    challenge:
      "A reference entry can be connected to many others. Those relationships determine what a query may retrieve and what needs editorial review.",
    flow: ["Content model", "Query routing", "Moderation", "Roadmap"],
    work: [
      "Model the relationships that the reference library needs to preserve.",
      "Plan the frontend, APIs, authentication, hosting and database together.",
      "Specify query routing, moderation, security review and risks before sequencing delivery.",
    ],
    outcome:
      "A design brief, data model, risk assessment and phased roadmap. This is an architecture exercise.",
  }),
  study({
    id: "editorial-agents",
    name: "Editorial agents",
    art: "editorial",
    industry: "Publishing",
    platforms: ["Automation", "API"],
    technologies: ["Langflow", "Node.js"],
    capabilities: ["ai", "agents", "integrations", "architecture"],
    scope:
      "Connecting research agents and image services in an editorial workflow.",
    challenge:
      "A marketing team needs to understand which part of a draft came from research and which part came from a creative instruction.",
    flow: ["Research", "Strategy", "Production", "Formats"],
    work: [
      "Separate research and production responsibilities in Langflow.",
      "Connect trend and image services through Node.js.",
      "Document the agent and API dependencies for the people operating the workflow.",
    ],
    outcome:
      "A mapped workflow that a non-technical editor can follow from research to output.",
  }),
  study({
    id: "sba504",
    image: "/projects/sba504.png",
    imageFit: "contain",
    name: "SBA 504 Loan Hub",
    art: "seo",
    industry: "Fintech",
    platforms: ["Web", "CMS"],
    technologies: ["Astro", "Sanity", "Vercel", "GA4", "JSON-LD"],
    capabilities: ["seo", "web", "cloud"],
    scope:
      "A static-first publishing system for commercial lending pages and lead capture.",
    challenge:
      "Editors need to publish new pages independently while keeping search metadata, canonical links and conversion events consistent.",
    flow: ["CMS fields", "Page template", "Static build", "Lead event"],
    work: [
      "Structure content in Sanity around reusable Astro templates.",
      "Generate canonical tags, structured data, sitemap entries and crawler rules from the page data.",
      "Add spam filtering and conversion tracking to the enquiry path and check the build in staging.",
    ],
    outcome:
      "A repeatable editorial path from CMS entry to an indexable page with measurable enquiries.",
  }),
  study({
    id: "indoor-navigation",
    name: "Indoor navigation",
    art: "mobile",
    industry: "Mapping",
    platforms: ["Mobile"],
    technologies: ["Device sensors", "Pedestrian dead reckoning"],
    capabilities: ["mobile", "integrations"],
    scope: "Testing indoor movement estimates from a phone’s motion sensors.",
    challenge:
      "GPS can lose precision inside a building. A new positioning method needs a comparison with the current tracker before it can be relied on.",
    flow: ["Motion sensors", "Step estimate", "Heading", "Compare tracks"],
    work: [
      "Use step and heading estimates to update a position relative to the last point.",
      "Run the new calculation alongside the existing positioning framework for comparison.",
    ],
    outcome:
      "A parallel tracking path that lets a team evaluate movement estimates without replacing the existing tracker.",
  }),
  study({
    id: "review-integration",
    name: "Product reviews",
    art: "integration",
    industry: "Commerce",
    platforms: ["CMS", "API"],
    technologies: ["Ruby on Rails", "Avenue CMS", "Yotpo"],
    capabilities: ["web", "integrations"],
    scope: "A product-specific review widget inside an existing store.",
    challenge:
      "A review is useful only when the store can associate it with the product being viewed.",
    flow: ["Product page", "Product ID", "Reviews API", "Widget"],
    work: [
      "Connect the store’s Rails layer to the reviews service.",
      "Bind the widget to the current catalog item on each product page.",
    ],
    outcome: "Reviews appear alongside the product they describe.",
  }),
  study({
    id: "sign-in",
    name: "Sign-in and sessions",
    art: "authentication",
    industry: "Software",
    platforms: ["Web"],
    technologies: ["Next.js", "OpenID Connect"],
    capabilities: ["security", "integrations", "web"],
    scope:
      "Introducing OpenID Connect into a Next.js application with existing session behaviour.",
    challenge:
      "A successful first login covers only one part of authentication. A returning user also encounters expired, refreshed and revoked sessions.",
    flow: ["Sign in", "Issue session", "Refresh", "Revoke"],
    work: [
      "Integrate the identity flow into the existing application structure.",
      "Exercise token issuance, renewal, expiry and revocation through the session lifecycle.",
    ],
    outcome:
      "A sign-in flow with explicit handling for the points where a session changes or ends.",
  }),
  study({
    id: "background-workers",
    name: "Background workers",
    art: "cloud",
    industry: "Fintech",
    platforms: ["Cloud", "API"],
    technologies: ["Python", "Flask", "Gunicorn", "Railway"],
    capabilities: ["cloud", "devops"],
    scope:
      "Deploying a Python service with a web dashboard and a long-running worker.",
    challenge:
      "The dashboard answers short requests while the worker needs to keep running. Coupling them gives both processes the wrong lifecycle.",
    walkthrough: {
      title: "One release, two processes",
      steps: [
        "Prepare the existing Python application for hosting.",
        "Configure each process for its runtime environment.",
        "Gunicorn serves the Flask dashboard and handles short web requests.",
        "The worker runs independently. A working dashboard alone cannot show that a background job is running.",
      ],
      note: "Keep the operating instructions for both processes together at handover.",
    },
    flow: ["Release", "Configuration", "Web dashboard", "Background worker"],
    work: [
      "Run Flask through Gunicorn and start the background process separately.",
      "Check continued operation and write down the release steps for handover.",
    ],
    outcome:
      "Independent web and worker processes with a documented release path.",
  }),
  study({
    id: "asset-library",
    name: "Partner media library",
    art: "media",
    industry: "Publishing",
    platforms: ["Web", "CMS"],
    technologies: [
      "React",
      "Next.js",
      "Tailwind CSS",
      "Better Auth",
      "TanStack",
      "CDN",
    ],
    capabilities: ["saas", "security", "web", "cloud"],
    scope:
      "A bilingual media library that gives partners access to their own brand assets.",
    challenge:
      "Staff organise several brands in one library. A distributor should only see the materials their organisation can use.",
    flow: ["Upload asset", "Assign brand", "Check access", "Deliver file"],
    work: [
      "Separate staff, administrator and partner permissions.",
      "Connect a bilingual React interface to a headless CMS and serve large assets through a CDN.",
    ],
    outcome: "One publishing workflow with a scoped view for each distributor.",
  }),
  study({
    id: "visual-discovery",
    name: "Visual software search",
    art: "search",
    industry: "Software",
    platforms: ["Web"],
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
    capabilities: ["web", "saas", "architecture"],
    scope:
      "Joining a visual search prototype and an existing website into one product.",
    challenge:
      "Neither codebase contains the whole experience. The live site and the prototype each have working pieces worth keeping.",
    flow: ["Compare builds", "Map features", "Merge data", "Refine search"],
    work: [
      "Map working search features and data dependencies across both implementations.",
      "Bring the prototype into the live experience and refine interaction states against the design.",
    ],
    outcome:
      "A consolidated search interface in place of two separate implementations.",
  }),
  study({
    id: "mythos-archive",
    featured: true,
    image: "/projects/mythos-archive.png",
    imageFit: "contain",
    name: "Mythos Archive",
    art: "mobile",
    industry: "Education",
    platforms: ["iOS", "Android"],
    technologies: ["React Native", "Expo", "Supabase", "RevenueCat"],
    capabilities: ["mobile", "integrations"],
    scope:
      "A mobile library for exploring mythology and managing subscriptions.",
    challenge:
      "How does a reader move between stories and keep access after changing devices?",
    flow: ["Browse worlds", "Open story", "Check access", "Restore purchase"],
    work: [
      "Connect the story library to the mobile experience.",
      "Keep purchases, restores and account entitlements in sync.",
    ],
    outcome:
      "A reader can explore linked stories and check subscription access.",
  }),
  study({
    id: "clearance",
    image: "/project-shots/project-clearance.webp",
    imageFit: "contain",
    name: "Clearance AI",
    art: "compliance",
    industry: "Compliance",
    platforms: ["Web"],
    technologies: ["AI workflows"],
    capabilities: ["ai", "architecture"],
    scope: "An engineering study of clearance workflows and decision support.",
    challenge: "Which steps can a model prepare for a reviewer?",
    flow: ["Request", "Check", "Review", "Decision"],
    work: ["Keep the reviewer’s decision separate from automated analysis."],
    outcome: "A review process with a visible decision point.",
  }),
  study({
    id: "evidero",
    image: "/project-shots/project-evidero.webp",
    imageFit: "contain",
    name: "Evidero",
    art: "seo",
    industry: "Compliance",
    platforms: ["Web"],
    technologies: ["Technical SEO"],
    capabilities: ["seo"],
    scope: "How people discover B2B compliance software through search.",
    challenge:
      "How can a search query lead a buyer to the right product information?",
    flow: ["Search intent", "Topic", "Page", "Enquiry"],
    work: ["Group related queries by the problem a buyer needs to solve."],
    outcome: "A structure for planning search content.",
  }),
  study({
    id: "third-app",
    image: "/projects/third-app.png",
    imageFit: "contain",
    name: "ThirdApp",
    art: "authentication",
    industry: "Safety",
    platforms: ["Mobile", "API"],
    technologies: ["Mobile APIs"],
    capabilities: ["mobile", "security"],
    scope:
      "A privacy-focused mobile safety product with secure records and export.",
    challenge: "How should a person control the information in an export?",
    flow: ["Record", "Select", "Review", "Export"],
    work: [
      "Separate stored records from the subset a person chooses to share.",
    ],
    outcome: "An export a person can review before sharing.",
  }),
  study({
    id: "noti",
    image: "/projects/noti.png",
    imageFit: "contain",
    name: "Noti",
    art: "integration",
    industry: "Fintech",
    platforms: ["Bot", "API"],
    technologies: ["Telegram"],
    capabilities: ["integrations"],
    scope: "A Telegram interface for following blockchain activity.",
    challenge: "Which changes are useful enough to send to a subscriber?",
    flow: ["Event", "Filter", "Format", "Notify"],
    work: ["Connect chain monitoring to a messaging workflow."],
    outcome: "Relevant activity can reach a subscriber in a conversation.",
  }),
  study({
    id: "minio",
    image: "/projects/minio.png",
    imageFit: "contain",
    name: "MinIO",
    art: "cloud",
    industry: "Infrastructure",
    platforms: ["Cloud", "API"],
    technologies: ["Object storage", "S3 API"],
    capabilities: ["cloud", "integrations"],
    scope: "An engineering study of object storage with an S3-compatible API.",
    challenge:
      "How should an application separate its file metadata from the objects it stores?",
    flow: ["File", "Object key", "Storage", "Lookup"],
    work: [
      "Use an object key to connect application metadata to stored content.",
    ],
    outcome:
      "A storage interface that can be exercised independently of the application.",
  }),
  study({
    id: "nexacare",
    image: "/projects/nexacare.png",
    imageFit: "contain",
    name: "NexaCare Tech",
    art: "clinical",
    industry: "Healthcare",
    platforms: ["API", "Cloud"],
    technologies: ["AWS", "Node.js", "PostgreSQL"],
    capabilities: ["ai", "cloud", "architecture"],
    scope: "Healthcare data services and AI assistants on an AWS backend.",
    challenge:
      "How can a product connect an assistant to a structured data service?",
    flow: ["Request", "Node.js API", "PostgreSQL", "Response"],
    work: [
      "Keep the data access rules in the service that owns the records.",
      "Use an API to control the context supplied to the assistant.",
    ],
    outcome: "A clear boundary between an assistant and the data service.",
  }),
  studio(
    {
      id: "relay",
      name: "Relay",
      art: "relay",
      industry: "Operations",
      platforms: ["Web", "Database"],
      technologies: [
        "Next.js",
        "TypeScript",
        "Neon",
        "PostgreSQL",
        "Drizzle",
        "Row-level security",
      ],
      capabilities: ["agents", "saas", "security", "architecture"],
      urls: [{ label: "relay.bpulse.dev", href: "https://relay.bpulse.dev/" }],
      scope:
        "A workspace that brings profiles, people, channels and opportunities into one place, so every lead has context, an owner and a next move.",
      challenge:
        "Client acquisition runs across inboxes, marketplaces, spreadsheets and chats. Each tool holds a fragment, so a reply goes cold or two people message the same prospect.",
      walkthrough: {
        title: "From a found lead to a sent message",
        steps: [
          "Import a lead from a marketplace, an inbox or a spreadsheet.",
          "Score it against the organisation's own rubric, not a generic model.",
          "Draft the message from the facts on file, in the sender's calibrated voice.",
          "A person reviews, edits and sends; the reply returns to the same record.",
        ],
        note: "The workspace holds the context; a person still decides what to send.",
      },
      flow: ["Find", "Qualify", "Reach", "Follow through"],
      work: [
        "Eight workspaces share the same leads, profiles and history, from the daily queue to team oversight.",
        "Prospect Check scores each lead against the organisation’s own rubric and returns a verdict: send, research more or skip.",
        "Drafts are written in each person’s calibrated voice from facts on file. A person reviews, edits and sends.",
        "Each organisation’s data is isolated at the database level, scoped in PostgreSQL with row-level security.",
        "One lead record drives every screen, so a reply cannot diverge between the queue, the inbox and the team view.",
        "Access rules live in the database policies rather than in application code, where a careless query could skip them.",
      ],
      outcome:
        "Live at relay.bpulse.dev with a free plan and no card required. Pro and Team plans are listed as coming soon.",
    },
    "live",
    [
      {
        personId: "aneeb",
        line: "Product owner for Relay, the studio’s business development workspace.",
      },
    ]
  ),
  studio(
    {
      id: "clipdesk",
      name: "Clipdesk",
      art: "clipdesk",
      industry: "Publishing",
      platforms: ["Desktop", "Web"],
      technologies: ["macOS", "Ollama"],
      capabilities: ["architecture", "integrations"],
      urls: [
        { label: "clipdesk.bpulse.dev", href: "https://clipdesk.bpulse.dev/" },
        {
          label: "Source on GitHub",
          href: "https://github.com/aneebiqbal/dare-engine",
        },
      ],
      scope:
        "Open-source creator intelligence that researches an audience, invents video ideas and writes scripts with AI models running on your own Mac.",
      challenge:
        "The hardest part of creating is knowing what to create. Research piles up across tabs and half-ideas, and no script gets written.",
      walkthrough: {
        title: "From a niche to a script",
        steps: [
          "Point the app at a niche and let it read public sources.",
          "Keep the evidence link beside every claim it collects.",
          "Rank the private premises and choose one idea to make.",
          "Write the scene-by-scene script, check its claims and open the teleprompter.",
        ],
        note: "The models run on the creator's own Mac, so the research and the transcripts stay there.",
      },
      flow: ["Research", "Invent", "Write", "Produce"],
      work: [
        "Research public sources for what a niche is asking and watching, and keep links to the evidence behind every idea.",
        "Rank eight to ten private premises and select one original video idea.",
        "Write a scene-by-scene script with a claim check, then export a production PDF and open a teleprompter.",
        "Run model inference on the creator’s own Apple Silicon Mac through Ollama. Recordings and transcripts stay there.",
        "The repository is public under the MIT licence, so a creator can read exactly what the model was given and change it.",
        "The macOS preview is built from the same repository; signed installers and a Windows build are the remaining release work.",
      ],
      outcome:
        "An early engineering beta under the MIT licence: run it from source, or download the macOS 0.4.0 developer preview. Shorts are in preview. Signed installers and a Windows build are still ahead.",
    },
    "ongoing",
    [
      {
        personId: "aneeb",
        line: "Author of Clipdesk; the source, the release history and the macOS preview come from the same public repository.",
      },
    ]
  ),
  studio(
    {
      id: "kept",
      name: "Kept",
      art: "kept",
      industry: "Software",
      platforms: ["Web"],
      technologies: ["Next.js", "TypeScript", "PostgreSQL"],
      capabilities: ["saas", "architecture", "web"],
      urls: [{ label: "kept.bpulse.dev", href: "https://kept.bpulse.dev/" }],
      scope:
        "An execution workspace for software teams: project context, weekly work and client commitments in one place.",
      challenge:
        "Delivery updates live in chats, tickets and meetings. A client asks what happened, and someone has to reconstruct the week from memory.",
      walkthrough: {
        title: "From a client commitment to a visible week",
        steps: [
          "Keep the project context beside the work, not in a separate folder.",
          "Plan the week against what was promised to the client.",
          "Record daily progress and blockers without chasing people.",
          "Show the client what moved, what is stuck and what is due.",
        ],
        note: "The public site describes Kept as an execution OS for software teams. Paid plans are not published.",
      },
      flow: ["Context", "Plan", "Update", "Commit"],
      work: [
        "Connect project knowledge, weekly planning and client commitments in one workspace.",
        "Show daily updates, blockers and due commitments on a team overview.",
        "Keep client-aware replies beside the work they refer to.",
        "Early access is stated on the public pricing page: free for the first 30 organisations.",
      ],
      outcome:
        "Public at kept.bpulse.dev in early access. The pricing page states the product is free for the first 30 organisations and that paid plans will come later.",
    },
    "ongoing",
  ),
  studio(
    {
      id: "perkly",
      name: "Perkly",
      art: "perkly",
      industry: "Education",
      platforms: ["Web", "Browser extension"],
      technologies: ["Next.js", "TypeScript", "PostgreSQL", "Drizzle"],
      capabilities: ["ai", "saas", "security", "architecture"],
      urls: [{ label: "perkly.bpulse.dev", href: "https://perkly.bpulse.dev/" }],
      scope:
        "A browser companion for asking better questions, discovering useful skills and, later, optional sponsor-funded rewards.",
      challenge:
        "People already work beside AI tools, but a rough question stays rough, learning is scattered, and attention is usually taken rather than chosen.",
      walkthrough: {
        title: "From a rough draft to a clearer next step",
        steps: [
          "Type or paste a draft into Perkly. The companion does not read another site.",
          "Improve the draft with context, objective, constraints and the output wanted.",
          "Open Learn for a term, a resource or a practical next skill.",
          "Choose Discover only if a labelled sponsored card is wanted.",
        ],
        note: "Prompt improvement currently runs as rules in the browser. The extension is limited to Perkly's own demonstration surface.",
      },
      flow: ["Improve", "Learn", "Discover", "Rewards"],
      work: [
        "A Next.js application, PostgreSQL ledger and WXT extension live in the Perkly repository.",
        "Prompt improvement is deterministic and runs in the browser, with no network request.",
        "The advertising engine is rules-based. Campaigns remain simulated until commercial gates close.",
        "The marketing site is public at perkly.bpulse.dev. On 30 December 2026 the health check reported the database unavailable.",
      ],
      outcome:
        "Early access. The marketing site is public. The extension is not on the Chrome Web Store. Real payments and withdrawals are not open.",
    },
    "ongoing",
  ),
  studio(
    {
      id: "breakthrough-pulse",
      image: "/projects/breakthrough-pulse.png",
      imageFit: "contain",
      name: "Breakthrough Pulse",
      art: "website",
      industry: "Software",
      platforms: ["Web"],
      technologies: ["Next.js", "React", "TypeScript", "JSON-LD"],
      capabilities: ["web", "seo", "architecture"],
      scope:
        "The engineering directory, work library and project intake you are using now.",
      challenge:
        "Visitors can arrive with a technology, a person or a business problem in mind. Each route should lead to relevant work and a useful next conversation.",
      walkthrough: {
        title: "From one content record to every surface",
        steps: [
          "Write a project, capability or person once in a typed content module.",
          "Build the page, its search metadata and its share image from that record.",
          "Give the sitemap the page's own update date, not the build date.",
          "Carry the page's starting point into the enquiry when a visitor asks to begin.",
        ],
        note: "One source of truth keeps the page, the metadata and the sitemap from drifting apart.",
      },
      flow: ["Explore work", "Find expertise", "Choose scope", "Send brief"],
      work: [
        "Use the same project and capability records for search, navigation and page metadata.",
        "Keep offer prices in a shared schedule and carry the enquiry’s starting point into intake.",
        "Every public route is generated at build time, so the site has no runtime content dependency.",
        "Project covers are served as 1200px WebP; the PNG originals are kept only for share cards.",
        "A CI job crawls the production build for status, canonical, metadata, structured data and broken links.",
      ],
      outcome:
        "Connected project, capability and profile pages with a shared path into a project brief. The last audit crawled 129 public URLs with no broken internal links and no schema failures.",
    },
    "ongoing",
    [
      {
        personId: "aneeb",
        line: "Founder and product owner for the studio website and publishing platform.",
      },
    ]
  ),
  study({
    id: "enquiry-path",
    name: "The Enquiry Path",
    art: "relay",
    industry: "Operations",
    platforms: ["Web", "API"],
    technologies: ["Next.js", "Postgres", "Resend"],
    capabilities: ["web", "integrations"],
    scope:
      "The path a customer's brief takes from a form to the studio's inbox, and the receipt that confirms it was stored.",
    challenge:
      "A brief can be reported as received and still exist nowhere. The form said thank you while the database was gone, the sending domain was unverified, and the fallback wrote to a disk that is wiped between instances.",
    flow: ["Form", "Validate", "Store", "Notify", "Receipt"],
    work: [
      "Made the intake report where the brief actually lives, not where it was attempted.",
      "Refused success when neither the database nor a delivered email held the brief.",
      "Removed the ephemeral disk fallback that made a loss look like a save.",
      "Kept the brief out of the log drain, where a failed query had been writing it.",
    ],
    outcome:
      "A stored brief with a verified row, a duplicate-safe retry, and a receipt that confirms the row exists. A labelled test enquiry returned stored:database and the row was read back from the table.",
  }),
  study({
    id: "measurement-path",
    name: "The Measurement Path",
    art: "seo",
    industry: "Operations",
    platforms: ["Web"],
    technologies: ["Umami", "PostHog", "Content-Security-Policy"],
    capabilities: ["web"],
    scope:
      "The analytics that decides whether any of the publishing and the tools are working.",
    challenge:
      "Analytics was switched on and recorded nothing. The policy allowed only the site's own origin, so the browser requested both trackers and then refused to run them, and the page event fired before the tracker had defined itself.",
    flow: ["Flag", "Policy", "Script", "Event", "Record"],
    work: [
      "Allowed the analytics origins at build time, only when the flag and the key are set.",
      "Queued the page event until the tracker was ready, instead of dropping it.",
      "Proved the send in a browser rather than trusting the flag.",
    ],
    outcome:
      "A page event that reaches the gateway with zero policy violations, and a readiness probe that reports the state in booleans.",
  }),
];

const byId = new Map(projects.map((p) => [p.id, p]));
export const findProject = (id: string) => byId.get(id);
export function getProject(id: string) {
  const p = findProject(id);
  if (!p) throw new Error(`Unknown project: ${id}`);
  return p;
}
export const projectsForPerson = (id: string) =>
  projects.filter((p) => p.people.includes(id));
export const projectsForTechnology = (tech: string) =>
  projects.filter((p) => p.technologies.includes(tech));
export const projectsForCapability = (id: string) =>
  projects.filter((p) => p.capabilities.includes(id));
export const projectForLot = findProject;
export function relatedProjects(id: string, limit = 3) {
  const source = getProject(id);
  const score = (p: ProjectEntry) =>
    Number(p.industry === source.industry) * 3 +
    p.capabilities.filter((c) => source.capabilities.includes(c)).length * 2 +
    p.technologies.filter((t) => source.technologies.includes(t)).length;
  return projects
    .filter((p) => p.id !== id && score(p) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}
