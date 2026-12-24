/**
 * Editorial copy for the industry and technology pages.
 *
 * Every statement here restates something written on a project record in
 * `projects.ts`. Each problem and pattern names the records it is drawn from,
 * and the test beside this file checks that those records exist.
 *
 * A study describes an engineering pattern. Nothing here says the studio
 * delivered for a named company, and nothing here is an outcome, a metric or
 * a certification.
 */

export type DiscoverFaq = { question: string; answer: string };

/** One engineering problem, the pattern that answers it, and its sources. */
export type DiscoverProblem = {
  title: string;
  /** The answer in one short line, shown beside the title. */
  short?: string;
  /** Why the problem is hard. */
  body: string;
  /** The engineering pattern described on the source records. */
  approach: string;
  /** Project ids the statement is drawn from. */
  projects: string[];
};

export type IndustryCopy = {
  /** Page title, without the brand suffix. */
  title: string;
  description: string;
  /** The one sentence under the page heading. */
  lede: string;
  /** Project id used for the lead visual. */
  lead: string;
  problems: DiscoverProblem[];
  faq: DiscoverFaq[];
};

export type TechnologyCopy = {
  title: string;
  description: string;
  lede: string;
  /** Where the technology sits in the systems described. */
  role: string;
  /**
   * Drawn from a project when the technology has one. A technology listed
   * only in specialists' stacks has general patterns that name no project.
   */
  patterns: DiscoverProblem[];
  /**
   * Capability ids to link when no project supplies them. Editorial, and
   * only used for a technology with no project.
   */
  related?: string[];
  faq: DiscoverFaq[];
};

export const industryCopy: Record<string, IndustryCopy> = {
  fintech: {
    title: "Fintech and lending software engineering",
    description:
      "Engineering patterns for fintech and lending products: configurable identity checks, lending pages that editors publish themselves, and services that keep running after release.",
    lede: "Software for products where a rule change, a published page or a background job cannot be allowed to fail quietly.",
    lead: "deepidv",
    problems: [
      {
        title: "Verification rules change faster than the release calendar",
        short: "Put the checks in a visual builder, so a policy change needs no release.",
        body: "A new market can change which checks are required and in what order. When each change is made in application code, the compliance team waits for a release.",
        approach:
          "Represent document, biometric and screening checks as separate steps in a visual builder. Translate the configured flow into requests to verification APIs and keep the decision logic out of the host page, so a policy change belongs in the builder and the embedding application only needs the integration contract.",
        projects: ["deepidv"],
      },
      {
        title: "Editors publish, and search metadata has to stay consistent",
        short: "Generate canonical tags, structured data and sitemaps from the page data.",
        body: "Editors need to publish new lending pages independently while search metadata, canonical links and conversion events stay consistent on every page.",
        approach:
          "Structure content around reusable page templates and generate canonical tags, structured data, sitemap entries and crawler rules from the page data. Add spam filtering and conversion tracking to the enquiry path and check the build in staging.",
        projects: ["sba504"],
      },
      {
        title: "A working dashboard does not show that a job is running",
        short: "Run the dashboard and the worker as separate processes, each with its own lifecycle.",
        body: "A dashboard answers short requests while a worker needs to keep running. Coupling them gives both processes the wrong lifecycle.",
        approach:
          "Serve the web dashboard and start the background process separately, configure each for its own runtime, check continued operation and write the release steps down for handover.",
        projects: ["background-workers"],
      },
      {
        title: "Not every on-chain event deserves a message",
        body: "A subscriber following blockchain activity is only helped by the changes that matter to them.",
        approach:
          "Treat notification as a sequence: receive the event, filter it, format it, then send it through the messaging workflow.",
        projects: ["noti"],
      },
    ],
    faq: [
      {
        question:
          "Can a compliance team change a verification flow without a code release?",
        answer:
          "That is the pattern the DeepIDV study describes: checks are arranged in a visual builder, and the host application references the configured flow through an integration contract. The study describes the engineering pattern. It does not establish that the studio delivered it for that company.",
      },
      {
        question: "Does this page claim a financial licence or regulatory approval?",
        answer:
          "No. Nothing on this page is a licence, certification or regulatory claim. It describes software engineering problems and the patterns that address them.",
      },
    ],
  },

  healthcare: {
    title: "Healthcare software engineering",
    description:
      "Engineering patterns for healthcare products: moving a clinical data layer without splitting a patient’s history, live inventory in an ordering journey, and assistants kept behind a data service.",
    lede: "Software for clinical and ordering products, where two systems must always agree on the same patient, visit and stock.",
    lead: "sully",
    problems: [
      {
        title: "Two surfaces have to mean the same patient and the same visit",
        short: "Give both surfaces one shared model of the visit, before and after the move.",
        body: "A clinician can see one visit in a dashboard while an integration updates its record elsewhere. During a database move both surfaces still need to interpret the same patient and visit.",
        approach:
          "Give incoming visit data a consistent structure in the API, map the existing data to documents with explicit models, and build the dashboards against the new data layer so the relationship between a patient and their visits survives across both storage systems.",
        projects: ["sully"],
      },
      {
        title: "Stock changes between the product page and checkout",
        short: "Check the quantity again at checkout, and test the whole ordering path together.",
        body: "The quantity a practitioner saw when opening a product can change before they complete the order. Inventory updates and the ordering journey need to be tested together.",
        approach:
          "Bring current inventory into the product pages, check the available quantity again before the order completes, and exercise the whole ordering path in an end-to-end test that changes the inventory between viewing and checkout.",
        projects: ["fullscript"],
      },
      {
        title: "An assistant needs data without owning the rules for it",
        short: "Keep the rules in the data service and let an API decide what the assistant sees.",
        body: "Connecting an assistant to structured healthcare data raises the question of where the access rules live.",
        approach:
          "Keep the data access rules in the service that owns the records and use an API to control the context supplied to the assistant, so there is a clear boundary between the two.",
        projects: ["nexacare"],
      },
    ],
    faq: [
      {
        question:
          "Can a data layer be moved while dashboards and integrations stay in use?",
        answer:
          "The Sully.ai study describes the pattern: one shared model for visit data across the dashboard and the integration layer, with the existing data mapped to the new store. Its scope is data migration and clinical tooling, described as an engineering study.",
      },
      {
        question: "Does this page claim a healthcare compliance certification?",
        answer:
          "No. Nothing on this page is a certification or regulatory claim. The studies describe data modelling, integration and testing patterns.",
      },
    ],
  },

  commerce: {
    title: "Commerce and marketplace engineering",
    description:
      "Engineering patterns for commerce, marketplaces and logistics: shipment lifecycles across carriers, buyer-specific pricing, natural-language matching and review steps before fulfilment.",
    lede: "Software for marketplaces and logistics, where carriers, prices and buyers rarely describe the same thing the same way.",
    lead: "wearmeout",
    problems: [
      {
        title: "Carrier events arrive late and in different vocabularies",
        short: "Map every carrier to one vocabulary and check the current state before accepting an event.",
        body: "Two carriers can describe the same delivery stage differently, and a delayed pickup event can arrive after an in-transit update. A single status field loses the sequence.",
        approach:
          "Adapt each provider’s API to one shipping vocabulary. Model pickup, transit, exceptions and delivery as explicit transitions and compare an incoming event with the current state before accepting it, so a late event is flagged for review and the parcel does not move backwards.",
        projects: ["olx-mall"],
      },
      {
        title: "The price depends on the buyer, and the cart cannot wait",
        short: "Price inside the cart and move inventory and fulfilment to background jobs.",
        body: "Wholesale prices depend on the buyer and the order. Work that happens after purchase, such as inventory sync, should not hold up the cart.",
        approach:
          "Resolve prices inside cart management for multi-vendor orders, group items by supplier, and move inventory synchronisation and fulfilment into background jobs that report changes through notifications.",
        projects: ["magaloop"],
      },
      {
        title: "People describe a need, not a category",
        short: "Read the request with language-model search, then rank by job type, location and ratings.",
        body: "A homeowner can describe a leaking sink more easily than they can name a service category, and the best match also has to work nearby.",
        approach:
          "Interpret the request through language-model search, rank professionals using job type, location and ratings, and connect the recommendation to the booking workflow.",
        projects: ["myusta"],
      },
      {
        title: "A generated product needs a decision before production",
        body: "An image request can fail at a provider or produce something unsuitable for print. A paid order needs a review step before it reaches production.",
        approach:
          "Check the prompt before generation and the image afterwards, provide a fallback when a generation service fails, and keep the paid order in a queue until a member of staff approves the design.",
        projects: ["wearmeout"],
      },
      {
        title: "The same control appears on several screens and two platforms",
        body: "A price filter on a search screen and a price field in a listing editor express the same data. Each platform needs consistent controls as the app evolves.",
        approach:
          "Move common controls into a shared component library, rebuild the listing and filter screens on it, and apply the same rules to the dealer views.",
        projects: ["dubizzle-motors"],
      },
    ],
    faq: [
      {
        question: "How are out-of-order delivery events handled?",
        answer:
          "The pattern in the OLX Mall study is to compare each incoming event with the current state of the parcel before updating it. An event that would move the parcel backwards is kept for review. This is an engineering study of the pattern.",
      },
      {
        question:
          "Can slow work such as inventory sync be kept out of the checkout path?",
        answer:
          "Yes, as a pattern: the Magaloop study separates inventory updates and fulfilment into background tasks so the buyer sees the priced order while the slower work runs separately.",
      },
    ],
  },

  compliance: {
    title: "Identity and compliance software engineering",
    description:
      "Engineering patterns for compliance, identity and safety products: tenant isolation at the data layer, reviewer-led decisions, user-controlled exports and search structure for B2B compliance software.",
    lede: "Software for compliance and identity products, where the boundary holds in the data and the decision stays with a person.",
    lead: "tenant-isolation",
    problems: [
      {
        title: "A permission check in the interface does not protect the data",
        short: "Enforce the tenant boundary with row-level policies at the data layer.",
        body: "A check in the interface cannot protect evidence if an underlying query can still cross an organisation boundary.",
        approach:
          "Review how organisations, users and evidence relate, apply row-level access policies at the data layer, and provide administration separately from the tenant workspace.",
        projects: ["tenant-isolation"],
      },
      {
        title: "A model can prepare a review, but not make the decision",
        short: "Keep the reviewer’s decision separate from the automated analysis.",
        body: "A clearance workflow raises the question of which steps a model can prepare for a reviewer.",
        approach:
          "Keep the reviewer’s decision separate from automated analysis, so the process has a visible decision point.",
        projects: ["clearance"],
      },
      {
        title: "A person should control what an export contains",
        short: "Separate what is stored from what a person chooses to share.",
        body: "A safety product holds private records. Sharing them should never mean sharing all of them.",
        approach:
          "Separate stored records from the subset a person chooses to share, and let them review the export before sharing it.",
        projects: ["third-app"],
      },
      {
        title: "Buyers find compliance software through the problem they have",
        body: "A search query has to lead a buyer to the right product information.",
        approach:
          "Group related queries by the problem a buyer needs to solve and plan the content structure from those groups.",
        projects: ["evidero"],
      },
    ],
    faq: [
      {
        question: "Where should tenant isolation be enforced?",
        answer:
          "At the data layer. The compliance workspace study applies row-level access policies so that the boundary holds even when a query is written incorrectly in the interface. Regulatory certification is outside the scope of that study.",
      },
      {
        question: "Does this page claim a compliance certification?",
        answer:
          "No. Nothing on this page is a certification, audit result or regulatory claim. It describes software engineering patterns.",
      },
    ],
  },

  publishing: {
    title: "Publishing and content platform engineering",
    description:
      "Engineering patterns for publishing, media and education products: content models for AI-assisted queries, editorial agent workflows, partner-scoped media libraries and subscription access.",
    lede: "Software for publishers and content platforms, where every reader, partner and editor should see exactly what is theirs.",
    lead: "mythos-archive",
    problems: [
      {
        title: "The relationships between entries decide what a query may retrieve",
        short: "Model the relationships first, then plan query routing and moderation on top.",
        body: "A reference entry can be connected to many others. Those relationships determine what a query may retrieve and what needs editorial review.",
        approach:
          "Model the relationships the library needs to preserve, plan the frontend, APIs, authentication, hosting and database together, and specify query routing, moderation and security review before sequencing delivery.",
        projects: ["knowledge-architecture"],
      },
      {
        title: "An editor needs to know where each part of a draft came from",
        short: "Give research and production to separate agents and document what each depends on.",
        body: "A marketing team needs to understand which part of a draft came from research and which part came from a creative instruction.",
        approach:
          "Separate research and production responsibilities between agents, connect the outside services through an API layer, and document the agent and API dependencies for the people operating the workflow.",
        projects: ["editorial-agents"],
      },
      {
        title: "Several brands share one library, and each partner sees their own",
        short: "Separate staff, administrator and partner permissions.",
        body: "Staff organise several brands in one library. A distributor should only see the materials their organisation can use.",
        approach:
          "Separate staff, administrator and partner permissions, connect a bilingual interface to a headless CMS and serve large assets through a CDN.",
        projects: ["asset-library"],
      },
      {
        title: "A reader keeps access after changing devices",
        body: "A subscription library has to answer how a reader moves between stories and keeps access on a new device.",
        approach:
          "Connect the story library to the mobile experience and keep purchases, restores and account entitlements in sync.",
        projects: ["mythos-archive"],
      },
    ],
    faq: [
      {
        question: "What comes before building an AI-assisted reference product?",
        answer:
          "The knowledge architecture study is a discovery sprint: a design brief, a data model, a risk assessment and a phased roadmap. It is an architecture exercise, described as such.",
      },
      {
        question: "Can a non-technical editor follow an agent workflow?",
        answer:
          "That is the aim of the editorial agents study: a mapped workflow from research to output, with research and production kept as separate responsibilities.",
      },
    ],
  },

  software: {
    title: "Software and infrastructure engineering",
    description:
      "Engineering patterns for software products and infrastructure: session lifecycles, merging two codebases into one product, search across browser surfaces and row-scoped internal tools.",
    lede: "Software for product teams: sign-in that survives real sessions, search that works everywhere and tools that keep their context.",
    lead: "relay",
    problems: [
      {
        title: "Authentication continues after the first successful login",
        short: "Exercise issuance, renewal, expiry and revocation, not only the first login.",
        body: "A successful first login covers only one part of authentication. A returning user also encounters expired, refreshed and revoked sessions.",
        approach:
          "Integrate the identity flow into the existing application structure and exercise token issuance, renewal, expiry and revocation through the whole session lifecycle.",
        projects: ["sign-in"],
      },
      {
        title: "Neither codebase contains the whole product",
        short: "Map what works in each codebase, then merge the prototype into the live product.",
        body: "A prototype and a live site can each have working pieces worth keeping, with neither holding the complete experience.",
        approach:
          "Map the working features and data dependencies across both implementations, bring the prototype into the live experience and refine the interaction states against the design.",
        projects: ["visual-discovery"],
      },
      {
        title: "The same search has to work across several surfaces",
        short: "Sync search criteria between the extension and its API, and keep suggestions apart from saved searches.",
        body: "A recruiter moves between multiple search surfaces. Each presents filters differently, but saving and finding the same search should work consistently.",
        approach:
          "Capture and synchronise search criteria between a browser extension and its API, keep suggested queries separate from saved searches, and check that the search index is ready before asserting results in automated tests.",
        projects: ["boolerize"],
      },
      {
        title: "A conversation loses its context at handover",
        body: "A conversation can lose its context when the person picking it up has no record of what was agreed or who owns the next step.",
        approach:
          "Keep conversations, tasks and decisions connected to a single record, prepare information for review while leaving external communication with a person, and scope data access in the database with row-level security.",
        projects: ["relay"],
      },
      {
        title: "A new method has to be compared before it is trusted",
        body: "GPS can lose precision inside a building. A new positioning method needs a comparison with the current tracker before it can be relied on.",
        approach:
          "Run the new calculation alongside the existing framework, so a team can evaluate the estimates without replacing what already works.",
        projects: ["indoor-navigation"],
      },
    ],
    faq: [
      {
        question: "Which of these are the studio’s own products?",
        answer:
          "Relay, the internal business development workspace, and the Breakthrough Pulse website are studio projects and are marked with their own status. The other entries are engineering studies.",
      },
      {
        question: "What does a sign-in integration have to cover beyond login?",
        answer:
          "The sign-in study covers token issuance, renewal, expiry and revocation, because a returning user meets all four.",
      },
    ],
  },
};

export const technologyCopy: Record<string, TechnologyCopy> = {
  react: {
    title: "React engineering",
    description:
      "How React appears across the bpulse catalog: embeddable flows, dashboards on live operational data and partner-scoped interfaces, with the projects and specialists behind each pattern.",
    lede: "The interface layer in most of the catalog, from an embeddable verification flow to clinical dashboards and partner libraries.",
    role: "Interface layer",
    patterns: [
      {
        title: "A flow that lives inside another company’s product",
        body: "An identity check often runs inside a partner’s onboarding, not on its own site.",
        approach:
          "Expose the configured flow through a React integration so a partner can embed it, and keep the decision logic out of the host page.",
        projects: ["deepidv"],
      },
      {
        title: "Screens that read data which is still changing",
        body: "Inventory can change between a product page and checkout, and a visit can be updated by an integration while a clinician is looking at it.",
        approach:
          "Read current data into responsive pages, recheck it at the point of commitment, and build dashboards against one shared model of the data.",
        projects: ["fullscript", "sully"],
      },
      {
        title: "One interface, a different view for each role",
        body: "Staff, administrators and partners use the same library and should not see the same things.",
        approach:
          "Separate the permissions first, then connect the interface to the services behind it: a CMS and CDN in one study, identity and order services in another.",
        projects: ["asset-library", "wearmeout"],
      },
    ],
    faq: [
      {
        question: "Can a React flow be embedded in a host application?",
        answer:
          "The DeepIDV study describes that pattern: the same configured flow is exposed through a React integration, and the host application only needs the integration contract.",
      },
    ],
  },

  "next-js": {
    title: "Next.js engineering",
    description:
      "How Next.js appears across the bpulse catalog: sign-in and session handling in an existing application, row-scoped workspaces, and one record model behind pages, search and metadata.",
    lede: "The application framework behind the studio’s own products and several studies, from session handling to row-scoped workspaces.",
    role: "Application framework",
    patterns: [
      {
        title: "Identity added to an application that already has sessions",
        body: "Introducing OpenID Connect into an existing application means meeting the session behaviour already in place.",
        approach:
          "Integrate the identity flow into the existing structure and exercise issuance, renewal, expiry and revocation through the session lifecycle.",
        projects: ["sign-in"],
      },
      {
        title: "One set of records for pages, search and metadata",
        body: "Visitors arrive with a technology, a person or a business problem in mind, and each route should lead to relevant work.",
        approach:
          "Use the same project and capability records for search, navigation and page metadata, and carry the enquiry’s starting point into intake.",
        projects: ["breakthrough-pulse"],
      },
      {
        title: "An internal workspace on data scoped in the database",
        body: "An internal tool still needs a boundary around who can read which record.",
        approach:
          "Keep conversations, tasks and decisions on a single record and scope access in PostgreSQL with row-level security.",
        projects: ["relay"],
      },
    ],
    faq: [
      {
        question: "Is this website built with Next.js?",
        answer:
          "Yes. The Breakthrough Pulse website is a studio project in the catalog, and its record lists Next.js, React and TypeScript.",
      },
    ],
  },

  "node-js": {
    title: "Node.js engineering",
    description:
      "How Node.js appears across the bpulse catalog: APIs that give integration data one structure, service connectors in agent workflows, and controlled context for assistants.",
    lede: "The service layer between an interface and what it depends on: integrations, verification APIs and data services behind assistants.",
    role: "Service and API layer",
    patterns: [
      {
        title: "An API that gives integration data one structure",
        body: "Visit data arrives from an electronic health record integration and is read again by a dashboard.",
        approach:
          "Give the data a consistent structure in the API and map it to explicit models, so both surfaces interpret the same patient and visit.",
        projects: ["sully"],
      },
      {
        title: "Connecting outside services to a workflow",
        body: "An agent workflow depends on services it does not own.",
        approach:
          "Connect the trend and image services through Node.js and document the agent and API dependencies for the people operating the workflow.",
        projects: ["editorial-agents"],
      },
      {
        title: "Deciding what an assistant is allowed to see",
        body: "An assistant connected directly to a database inherits none of the rules around it.",
        approach:
          "Keep the access rules in the service that owns the records and use the API to control the context supplied to the assistant.",
        projects: ["nexacare"],
      },
    ],
    faq: [
      {
        question: "Where should business rules live when an assistant reads the data?",
        answer:
          "In the service that owns the records. The NexaCare Tech study describes an API that controls the context supplied to the assistant, which keeps a clear boundary between the two.",
      },
    ],
  },

  "ruby-on-rails": {
    title: "Ruby on Rails engineering",
    description:
      "How Ruby on Rails appears across the bpulse catalog: explicit shipment state transitions, cart pricing with background fulfilment, and APIs behind extensions and store integrations.",
    lede: "The backend in the commerce and logistics studies: shipment lifecycles, buyer-specific carts and the API behind a browser extension.",
    role: "Backend framework",
    patterns: [
      {
        title: "A lifecycle modelled as explicit transitions",
        body: "A single status field loses the order in which carrier events came in.",
        approach:
          "Adapt each provider’s API to one vocabulary, model each stage as a transition, and check the current state before accepting the next event.",
        projects: ["olx-mall"],
      },
      {
        title: "Pricing in the request, slow work in the background",
        body: "A wholesale cart has to answer the buyer while inventory and fulfilment catch up.",
        approach:
          "Resolve prices inside cart management and move inventory synchronisation and fulfilment into background jobs.",
        projects: ["magaloop"],
      },
      {
        title: "An API behind another surface",
        body: "A browser extension and an existing store both need a server that holds the durable record.",
        approach:
          "Synchronise search criteria between an extension and a Rails API in one study, and connect a store’s Rails layer to a reviews service in another.",
        projects: ["boolerize", "review-integration"],
      },
    ],
    faq: [
      {
        question: "How are regressions caught in a Rails ordering journey?",
        answer:
          "The Fullscript study exercises the ordering path in an end-to-end test, so changes to search and detail pages can be checked alongside checkout.",
      },
    ],
  },

  typescript: {
    title: "TypeScript engineering",
    description:
      "How TypeScript appears across the bpulse catalog: a tested browser extension, a row-scoped internal workspace, and one record model behind a site’s pages, search and metadata.",
    lede: "The language of the studio’s own products and of two studies: a browser extension with tested search behaviour and a merged search interface.",
    role: "Language",
    patterns: [
      {
        title: "A browser extension with tested search behaviour",
        body: "Saved searches and suggested queries have to behave the same on every surface a recruiter visits.",
        approach:
          "Keep suggested queries separate from saved searches and check that the search index is ready before asserting results in automated tests.",
        projects: ["boolerize"],
      },
      {
        title: "Records that drive more than one surface",
        body: "The same project and capability records feed navigation, search and metadata.",
        approach:
          "Hold the records in one place and derive each surface from them, with offer prices kept in a shared schedule.",
        projects: ["breakthrough-pulse"],
      },
      {
        title: "Two implementations brought into one",
        body: "A prototype and a live site each contain working pieces.",
        approach:
          "Map features and data dependencies across both, then merge the prototype into the live experience.",
        projects: ["visual-discovery"],
      },
    ],
    faq: [
      {
        question: "Which studio products are written in TypeScript?",
        answer:
          "The records for Relay and the Breakthrough Pulse website both list TypeScript with Next.js.",
      },
    ],
  },

  postgresql: {
    title: "PostgreSQL engineering",
    description:
      "How PostgreSQL appears across the bpulse catalog: row-level security for scoped access, a data service that owns its rules, and the store behind a healthcare ordering journey.",
    lede: "The relational store where access is decided, from row-level security to a data service that owns its rules.",
    role: "Relational database",
    patterns: [
      {
        title: "Access scoped in the database, not the interface",
        body: "An interface check alone leaves the underlying query free to return more than it should.",
        approach:
          "Scope data access in PostgreSQL using row-level security, so the boundary is enforced where the records live.",
        projects: ["relay"],
      },
      {
        title: "A data service that owns its rules",
        body: "An assistant asks questions of structured healthcare data.",
        approach:
          "Put the API between the assistant and PostgreSQL, and keep the data access rules in the service that owns the records.",
        projects: ["nexacare"],
      },
      {
        title: "A quantity checked again before the order completes",
        body: "Stock displayed on a product page can be out of date by checkout.",
        approach:
          "Check the available quantity again before completing the order, and cover the path with a regression test that changes inventory in between.",
        projects: ["fullscript"],
      },
    ],
    faq: [
      {
        question: "Is row-level security a replacement for application permissions?",
        answer:
          "It is the layer underneath them. The Relay record describes access scoped in PostgreSQL with row-level security, and the compliance workspace study makes the same point: an interface check cannot protect a record if the query beneath it can cross a boundary.",
      },
    ],
  },

  python: {
    title: "Python engineering",
    description:
      "How Python appears across the bpulse catalog: language-model search that ends in a ranked shortlist, and services deployed as separate web and worker processes.",
    lede: "The language of the model and worker code in the catalog: language-model search and services with long-running workers.",
    role: "Language for model and worker code",
    patterns: [
      {
        title: "From an everyday description to a ranked shortlist",
        body: "A person describes the job in their own words, and the right provider also has to be nearby.",
        approach:
          "Interpret the request through language-model search, rank professionals using job type, location and ratings, and connect the result to booking through cloud functions.",
        projects: ["myusta"],
      },
      {
        title: "A web process and a worker with separate lifecycles",
        body: "A dashboard answers short requests. A worker has to keep running.",
        approach:
          "Serve the dashboard through a production web server, start the background process separately, and document the release steps for both.",
        projects: ["background-workers"],
      },
    ],
    faq: [
      {
        question: "Why run the worker separately from the web process?",
        answer:
          "Because a working dashboard alone cannot show that a background job is running. The background workers study gives each process its own lifecycle and keeps the operating instructions for both together.",
      },
    ],
  },

  aws: {
    title: "AWS engineering",
    description:
      "How AWS appears across the bpulse catalog and team: the backend of a healthcare data service study, and the cloud platform most often listed in specialists’ own stacks.",
    lede: "The cloud platform behind the healthcare data service study, and the one listed most often in the team’s own stacks.",
    role: "Cloud platform",
    patterns: [
      {
        title: "A data service and an assistant on one backend",
        body: "A product connects an assistant to structured healthcare data, and both run on the same cloud backend.",
        approach:
          "Keep the data access rules in the service that owns the data and use an API to control the context supplied to the assistant, so the boundary between the two stays clear.",
        projects: ["nexacare"],
      },
    ],
    faq: [
      {
        question: "Is AWS Lambda counted on this page?",
        answer:
          "No. Lambda is tagged separately in the catalog and appears on the technologies index. This page covers projects tagged with AWS itself.",
      },
    ],
  },

  firebase: {
    title: "Firebase engineering",
    description:
      "How Firebase appears across the bpulse catalog: identity and an order queue behind an existing storefront, and a data layer migrated to another store without splitting the model.",
    lede: "A backend platform seen from both directions: connected to an existing interface in one study, and migrated away from in another.",
    role: "Backend platform",
    patterns: [
      {
        title: "Identity and an order queue behind an existing interface",
        body: "A storefront already has its interface. It needs sign-in, orders and a place for staff to approve a design before printing.",
        approach:
          "Connect the interface to identity and order services in Firebase, and combine payment handling with an order queue so a paid order waits for a person’s approval.",
        projects: ["wearmeout"],
      },
      {
        title: "Moving the data layer to another store",
        body: "During a database move, a dashboard and an integration both still need to interpret the same patient and visit.",
        approach:
          "Map the existing Firebase data to documents with explicit models and build the dashboards against the new data layer.",
        projects: ["sully"],
      },
    ],
    faq: [
      {
        question: "Can a product move off Firebase without a rewrite of its screens?",
        answer:
          "The Sully.ai study describes the pattern: the existing data is mapped to a new store with explicit models, and the dashboards are built against that data layer. It is an engineering study of the pattern.",
      },
    ],
  },

  "react-native": {
    title: "React Native engineering",
    description:
      "How React Native appears across the bpulse catalog: a shared component library across iOS and Android, and a subscription library whose access follows the reader between devices.",
    lede: "One codebase for iOS and Android in two studies: a marketplace app rebuilt on shared controls, and a subscription library whose access follows the reader.",
    role: "Cross-platform mobile framework",
    patterns: [
      {
        title: "One set of controls for both platforms",
        body: "A price filter on the search screen and a price field in a listing editor express the same data, and each platform needs consistent controls as the app evolves.",
        approach:
          "Move common controls into a shared component library used by the React Native screens. The screens share the library and can still use different layouts on iOS and Android.",
        projects: ["dubizzle-motors"],
      },
      {
        title: "Access that follows the reader",
        body: "A reader changes devices and expects their subscription to come with them.",
        approach:
          "Connect the library to the mobile experience and keep purchases, restores and account entitlements in sync.",
        projects: ["mythos-archive"],
      },
    ],
    faq: [
      {
        question: "Do iOS and Android have to look identical?",
        answer:
          "No. In the Dubizzle Motors study the screens share a component library and can use different layouts on each platform.",
      },
    ],
  },

  astro: {
    title: "Astro engineering",
    description:
      "How Astro appears in the bpulse catalog: a static-first publishing system where CMS fields feed reusable templates and search metadata is generated from the page data.",
    lede: "A static-first framework for sites that editors publish to: content in a CMS, reusable templates, and search metadata generated from the page data.",
    role: "Static-first site framework",
    patterns: [
      {
        title: "CMS fields in, indexable pages out",
        body: "Editors need to publish new pages independently while keeping search metadata, canonical links and conversion events consistent.",
        approach:
          "Structure the content around reusable Astro templates and generate canonical tags, structured data, sitemap entries and crawler rules from the page data.",
        projects: ["sba504"],
      },
      {
        title: "An enquiry path that can be measured",
        body: "A published page is only useful if the enquiries it produces are real and counted.",
        approach:
          "Add spam filtering and conversion tracking to the enquiry path, and check the build in staging before it goes out.",
        projects: ["sba504"],
      },
    ],
    faq: [
      {
        question: "Can editors publish without a developer?",
        answer:
          "That is the pattern in the SBA 504 Loan Hub study: a repeatable editorial path from a CMS entry to an indexable page.",
      },
    ],
  },

  supabase: {
    title: "Supabase engineering",
    description:
      "How Supabase appears in the bpulse catalog: the backend of a mobile subscription library, alongside React Native, Expo and RevenueCat.",
    lede: "The backend in a mobile subscription study, where accounts and entitlements have to agree with what the reader has bought.",
    role: "Backend platform",
    patterns: [
      {
        title: "Accounts and entitlements behind a mobile library",
        body: "A reader moves between stories, changes devices and expects to keep access.",
        approach:
          "Connect the story library to the mobile experience and keep purchases, restores and account entitlements in sync. The study lists Supabase with React Native, Expo and RevenueCat.",
        projects: ["mythos-archive"],
      },
    ],
    faq: [
      {
        question: "What does the mobile study use Supabase with?",
        answer:
          "The Mythos Archive study lists Supabase alongside React Native, Expo and RevenueCat.",
      },
    ],
  },

  llms: {
    title: "Language model engineering",
    description:
      "How bpulse approaches language models in a product: what happens when the output is wrong, what context the model receives, and which decisions stay with a person.",
    lede: "A language model treated as one component of a product: checked, correctable and replaceable when it fails.",
    role: "Language models",
    related: ["ai", "agents"],
    patterns: [
      {
        title: "Decide what happens when the model is wrong",
        body: "A model will sometimes return something unusable, and sometimes return nothing.",
        approach:
          "Check the input before the call and the output after it, and give the feature a fallback so a failed call does not become a failed task.",
        projects: [],
      },
      {
        title: "Control the context the model receives",
        body: "A model connected straight to a data store inherits none of the rules around that data.",
        approach:
          "Put an API between the model and the data, keep the access rules in the service that owns the data, and pass the model only what the request is allowed to see.",
        projects: [],
      },
      {
        title: "Keep the decision with a person",
        body: "Preparing a review and making the decision are different jobs.",
        approach:
          "Let the model prepare the material and leave a visible point where the responsible person decides.",
        projects: [],
      },
    ],
    faq: [
      {
        question: "What is settled before a language model goes into a product?",
        answer:
          "Three things: what the feature does when the model’s output is wrong, what data the model is allowed to receive, and which actions wait for a person.",
      },
    ],
  },

  rag: {
    title: "Retrieval-augmented generation (RAG) engineering",
    description:
      "How bpulse approaches retrieval-augmented generation: the content model that decides what can be retrieved, access rules applied before retrieval, and retrieval evaluated apart from the answer.",
    lede: "Retrieval in front of a language model, so answers come from your own material and only what the reader may see.",
    role: "Retrieval-augmented generation",
    related: ["ai", "architecture"],
    patterns: [
      {
        title: "The content model decides what can be retrieved",
        body: "An entry is connected to many others, and those relationships determine what a query should bring back.",
        approach:
          "Model the relationships first, then plan query routing and moderation on top of them.",
        projects: [],
      },
      {
        title: "Access rules apply before retrieval",
        body: "A retrieved passage that the reader was never allowed to see is a data leak with a friendly interface.",
        approach:
          "Scope retrieval by the same tenant and role boundaries as the rest of the product, at the data layer.",
        projects: [],
      },
      {
        title: "Retrieval is evaluated apart from the answer",
        body: "A wrong answer can come from the wrong passage or from a poor reading of the right one.",
        approach:
          "Keep examples of good and bad outputs, and check what was retrieved separately from what was written.",
        projects: [],
      },
    ],
    faq: [
      {
        question: "Where does a retrieval project usually start?",
        answer:
          "With the content: what the entries are, how they relate, and who may read each one. The model is chosen after that.",
      },
    ],
  },

  docker: {
    title: "Docker engineering",
    description:
      "How bpulse approaches containers: one image from development to production, one process per container, and the image as part of a written release path.",
    lede: "Containers as the unit of release: the same image in development and production, one process in each, and a release path someone else can follow.",
    role: "Containers",
    related: ["devops", "cloud"],
    patterns: [
      {
        title: "The same image everywhere",
        body: "A service that behaves differently in production than on a laptop is hard to debug and harder to hand over.",
        approach:
          "Build one image and configure it for each environment, so the thing that was checked is the thing that runs.",
        projects: [],
      },
      {
        title: "One process, one lifecycle",
        body: "A web process answers short requests and a worker has to keep running. Coupled together, both get the wrong lifecycle.",
        approach:
          "Run each process in its own container and observe each on its own terms.",
        projects: [],
      },
      {
        title: "The release path is written down",
        body: "A release that only one person can perform is a risk to the product.",
        approach:
          "Make the build and release repeatable and document the steps for handover.",
        projects: [],
      },
    ],
    faq: [
      {
        question: "Does every product need containers?",
        answer:
          "No. It depends on how each part runs and recovers. Containers earn their place when a service has more than one process or more than one environment to keep consistent.",
      },
    ],
  },

  kubernetes: {
    title: "Kubernetes engineering",
    description:
      "How bpulse approaches Kubernetes: whether a product needs it at all, health checks that reflect the real job, and rollouts that can be reversed.",
    lede: "Orchestration for services that have outgrown a single host. The first decision is whether a product needs it.",
    role: "Container orchestration",
    related: ["cloud", "devops"],
    patterns: [
      {
        title: "Whether it is needed at all",
        body: "Orchestration adds moving parts that someone has to operate after launch.",
        approach:
          "Choose a home for web services, background jobs and data based on how each part runs and recovers. Many products are better served by something simpler.",
        projects: [],
      },
      {
        title: "Health checks that reflect the job",
        body: "A process that responds is not necessarily a process that is doing its work.",
        approach:
          "Define health for each workload separately, so a worker is judged on its jobs and a web service on its requests.",
        projects: [],
      },
      {
        title: "A rollout that can be reversed",
        body: "A release should be something a team can detect as bad and undo.",
        approach:
          "Make the release repeatable and give the people running the service a way to detect and reverse a bad one.",
        projects: [],
      },
    ],
    faq: [
      {
        question: "When is Kubernetes the wrong choice?",
        answer:
          "When one host or a managed platform would run the product reliably. The operating cost of a cluster has to be justified by what the product needs.",
      },
    ],
  },
};
