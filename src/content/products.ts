import { getProject } from "./projects";

/**
 * Canonical product portfolio.
 *
 * One record per Breakthrough Pulse product. Pages, navigation, search,
 * structured data and the sitemap read from here. Screenshots under
 * public/products are captures of the public sites, taken on the date below.
 *
 * Adding a product means adding one record here, its project entry, and its
 * assets. Do not duplicate product facts in page components.
 */

export const productsCheckedOn = "30 December 2026";

export const releaseLabel = {
  "in-development": "In development",
  "private-alpha": "Private alpha",
  "early-access": "Early access",
  "public-beta": "Public beta",
  "generally-available": "Generally available",
  paused: "Paused",
} as const;

export type ReleaseState = keyof typeof releaseLabel;

/** @deprecated Use releaseLabel. Kept so older imports keep compiling. */
export const productStatusLabel = {
  live: releaseLabel["generally-available"],
  beta: releaseLabel["public-beta"],
  "generally-available": releaseLabel["generally-available"],
  "public-beta": releaseLabel["public-beta"],
  "early-access": releaseLabel["early-access"],
  "in-development": releaseLabel["in-development"],
  "private-alpha": releaseLabel["private-alpha"],
  paused: releaseLabel.paused,
} as const;

export type ProductStatus = keyof typeof productStatusLabel;
export type ProductView = { id: string; label: string; src: string; alt: string };
export type ProductFeature = { name: string; line: string; tag?: string };

export type ProductCta = {
  label: string;
  href: string;
  external: boolean;
};

type Extra = {
  spotlight: {
    stepLabels: [string, string, string, string];
    caption: string;
    access: string;
    summary: string;
  };
  release: ReleaseState;
  availability: string;
  category: string;
  audience: string;
  description: string;
  role: string;
  site: { href: string; host: string; available: boolean; note: string };
  cta: ProductCta;
  views: ProductView[];
  mobile: { src: string; alt: string };
  chips: string[];
  featuresTitle: string;
  features: ProductFeature[];
  notClaimed: string[];
  applicationCategory: string;
  operatingSystem: string;
  related: string[];
  brand: { accent: string; mark: string };
  capabilities: string[];
  offers?: { price: number; priceCurrency: string; description: string };
  license?: string;
  codeRepository?: string;
};

function product(slug: string, extra: Extra) {
  const p = getProject(slug);
  return {
    slug,
    id: slug,
    name: p.name,
    line: p.scope,
    purpose: p.challenge,
    verified: p.work,
    status: extra.release,
    lastVerified: productsCheckedOn,
    ...extra,
  };
}

export type Product = ReturnType<typeof product>;

export const products = [
  product("relay", {
    spotlight: {
      stepLabels: ["Find a lead", "Check the fit", "Draft a reply", "Follow up"],
      caption: "Prioritize leads and plan your next follow-up.",
      access: "Free plan, no card needed",
      summary:
        "Bring scattered conversations into one daily queue. See who needs a reply, why it matters and what to say.",
    },
    release: "generally-available",
    availability: "Public web app. Free plan open, no card required.",
    category: "Acquisition and sales intelligence",
    audience: "Founders and small teams who sell across inboxes, marketplaces and chats.",
    description:
      "Relay is a workspace that brings profiles, people, channels and opportunities into one place, so every lead has context, an owner and a next move.",
    role: "Business development · product owner Aneeb Iqbal",
    site: {
      href: "https://relay.bpulse.dev/",
      host: "relay.bpulse.dev",
      available: true,
      note: "Public site verified on 30 December 2026.",
    },
    cta: { label: "Visit Relay", href: "https://relay.bpulse.dev/", external: true },
    views: [
      {
        id: "home",
        label: "Today queue",
        src: "/products/relay/home.webp",
        alt: "Relay home page: the headline Growth has too many moving parts beside the Today queue with one next move prepared.",
      },
      {
        id: "workspaces",
        label: "Workspaces",
        src: "/products/relay/workspaces.webp",
        alt: "Relay page section One system, eight workspaces, listing Today and Inbox beside a ranked list of four moves.",
      },
      {
        id: "drafts",
        label: "Drafts",
        src: "/products/relay/drafts.webp",
        alt: "Relay page section AI prepares, people make the move, with a prepared reply waiting for a person to approve it.",
      },
    ],
    mobile: {
      src: "/products/relay/mobile.webp",
      alt: "Relay home page on a phone.",
    },
    chips: ["Free plan, no card", "Web app", "Pro and Team coming soon"],
    featuresTitle: "Eight workspaces, one set of leads",
    features: [
      { name: "Today", line: "The daily queue: what to do next, in order, with the reason beside it." },
      { name: "Inbox", line: "Every conversation across channels, sorted by whose move it is." },
      { name: "Leads", line: "Pipeline stages, scores and the evidence behind every qualification." },
      { name: "Prospect Check", line: "Research a prospect against a published rubric: send, dig deeper or skip." },
      { name: "Jobs & Proposals", line: "Job discovery, fit matching and proposal preparation." },
      { name: "Outreach", line: "Drafts in your voice from facts on file, reviewed by a person before anything sends." },
      { name: "Studio", line: "Turn your expertise into content." },
      { name: "Team", line: "Who owns what and how the work is spread." },
    ],
    notClaimed: [
      "Relay never sends a message for you. A person reviews, edits and sends.",
      "Pro and Team plans are listed as coming soon, without prices.",
    ],
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    related: ["/work/relay", "/technologies"],
    brand: { accent: "#3545ee", mark: "RelayMark" },
    capabilities: ["saas", "ai", "web"],
    offers: {
      price: 0,
      priceCurrency: "USD",
      description: "Free plan, no card required. Pro and Team plans are listed as coming soon.",
    },
  }),
  product("kept", {
    spotlight: {
      stepLabels: ["Add context", "Plan the week", "Track progress", "Update the client"],
      caption: "Track client promises and weekly progress.",
      access: "Free for the first 30 organisations",
      summary:
        "See what your team promised, what shipped and what’s blocked before the client asks.",
    },
    release: "early-access",
    availability:
      "Public site at kept.bpulse.dev. Early access: free for the first 30 organisations, as the product site states.",
    category: "Engineering execution and delivery",
    audience: "Software teams and agencies managing real client work.",
    description:
      "Kept connects project context, weekly work and client commitments so a team can see what happened without chasing updates.",
    role: "Studio product · early access",
    site: {
      href: "https://kept.bpulse.dev/",
      host: "kept.bpulse.dev",
      available: true,
      note: "Public site verified on 30 December 2026. Some inner routes redirect to sign-in.",
    },
    cta: { label: "Visit Kept", href: "https://kept.bpulse.dev/", external: true },
    views: [
      {
        id: "home",
        label: "Home",
        src: "/products/kept/home.webp",
        alt: "Kept home page: the headline Stop chasing your team for updates beside a team overview.",
      },
      {
        id: "pricing",
        label: "Early access",
        src: "/products/kept/pricing.webp",
        alt: "Kept pricing page: early access, free for the first 30 organisations.",
      },
    ],
    mobile: {
      src: "/products/kept/mobile.webp",
      alt: "Kept home page on a phone.",
    },
    chips: ["Early access", "Web app", "Free for the first 30 organisations"],
    featuresTitle: "One place for commitments and daily work",
    features: [
      { name: "Projects", line: "Imported knowledge and the context a delivery needs.", tag: "On the public site" },
      { name: "Weekly plan", line: "What the team committed to this week." },
      { name: "Today", line: "Daily updates that show progress without chasing people." },
      { name: "Inbox", line: "Client communication beside the work it belongs to." },
      { name: "Commitments", line: "What was promised to a client, tracked until it is met." },
      { name: "Blockers", line: "What is stuck, visible without a status meeting." },
    ],
    notClaimed: [
      "Kept is not a generic task manager and is not presented as a replacement for a client's own tools.",
      "Paid plans are not published. The public pricing page says paid plans will come later.",
    ],
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    related: ["/work/kept"],
    brand: { accent: "#1b4d6e", mark: "KeptMark" },
    capabilities: ["saas", "architecture", "web"],
    offers: {
      price: 0,
      priceCurrency: "USD",
      description: "Early access. The product site states it is free for the first 30 organisations.",
    },
  }),
  product("clipdesk", {
    spotlight: {
      stepLabels: ["Pick a topic", "Check sources", "Choose an idea", "Write and record"],
      caption: "Turn audience questions into video scripts on your Mac.",
      access: "Free and open source",
      summary:
        "Find out what your audience is asking and draft a scene-by-scene video script with AI running on your Mac.",
    },
    release: "public-beta",
    availability: "Open-source early beta. macOS 13+ developer preview. Not notarized.",
    category: "Creator and content intelligence",
    audience: "Independent creators who research, script and record on a Mac.",
    description:
      "Clipdesk researches an audience, invents video ideas and writes scripts with models running on the creator's own Mac.",
    role: "MIT licence · © 2026 Breakthrough Pulse",
    site: {
      href: "https://clipdesk.bpulse.dev/",
      host: "clipdesk.bpulse.dev",
      available: true,
      note: "Public site verified on 30 December 2026.",
    },
    cta: { label: "Visit Clipdesk", href: "https://clipdesk.bpulse.dev/", external: true },
    views: [
      {
        id: "home",
        label: "Home",
        src: "/products/clipdesk/home.webp",
        alt: "Clipdesk home page: the headline Never run out of great video ideas with a download button for macOS.",
      },
      {
        id: "brain",
        label: "Seven steps",
        src: "/products/clipdesk/brain.webp",
        alt: "Clipdesk page section One brain, everything your channel needs, showing the Research step of seven.",
      },
      {
        id: "screens",
        label: "App screens",
        src: "/products/clipdesk/screens.webp",
        alt: "Clipdesk page section with three app screens: idea and script, Script Studio and the teleprompter.",
      },
    ],
    mobile: {
      src: "/products/clipdesk/mobile.webp",
      alt: "Clipdesk home page on a phone.",
    },
    chips: ["Free and MIT licensed", "macOS 13+, Apple Silicon", "0.4.0 developer preview"],
    featuresTitle: "Seven steps from research to recording day",
    features: [
      { name: "Research", line: "Sweeps public sources for what people in your niche are asking and watching.", tag: "Available today" },
      { name: "Discover", line: "Finds real videos around a topic and keeps them as references.", tag: "Available today" },
      { name: "Understand", line: "Sorts audience questions and frustrations into patterns.", tag: "Available today" },
      { name: "Invent", line: "Ranks eight to ten private premises and selects one worth filming.", tag: "Available today" },
      { name: "Write", line: "A complete scene-by-scene script: what to say, show and do.", tag: "Available today" },
      { name: "Produce", line: "A production plan, a teleprompter and a PDF production book.", tag: "Shorts in preview" },
      { name: "Learn", line: "Remembers what you approve and reject, then steers the next ideas.", tag: "Available today" },
    ],
    notClaimed: [
      "Clipdesk does not predict or promise views.",
      "No Windows build yet, and the macOS app is not notarized.",
    ],
    applicationCategory: "MultimediaApplication",
    operatingSystem: "macOS",
    related: ["/work/clipdesk"],
    brand: { accent: "#ff6547", mark: "ClipdeskMark" },
    capabilities: ["ai", "web"],
    offers: {
      price: 0,
      priceCurrency: "USD",
      description: "Free and MIT licensed.",
    },
    license: "https://opensource.org/licenses/MIT",
    codeRepository: "https://github.com/aneebiqbal/dare-engine",
  }),
  product("perkly", {
    spotlight: {
      stepLabels: ["Start a draft", "Refine the prompt", "Explore resources", "Opt in to Discover"],
      caption: "Turn rough ideas into clearer AI prompts.",
      access: "Demo on Perkly’s site",
      summary:
        "Try the browser companion that turns a rough idea into a clearer prompt. Available on Perkly’s demo site.",
    },
    release: "early-access",
    availability:
      "Marketing site live at perkly.bpulse.dev. Early access. Not on the Chrome Web Store. Production database was unavailable on 30 December 2026, so pages that read it, including /learn, did not load.",
    category: "Learning, professional development and consent-first attention",
    audience:
      "Adult students, freelancers, professionals, entrepreneurs and lifelong learners, starting in Pakistan.",
    description:
      "Perkly is a browser companion designed to help people ask better questions, discover useful skills and learn alongside the AI tools they already use. Its proposed attention marketplace allows members to participate voluntarily in eligible sponsor-funded rewards.",
    role: "Built in Pakistan by Breakthrough Pulse",
    site: {
      href: "https://perkly.bpulse.dev/",
      host: "perkly.bpulse.dev",
      available: true,
      note: "Homepage, how-it-works, extension and community returned 200 on 30 December 2026. /api/health returned 503 because the database was unavailable. /learn returned 500. /earn returned 404.",
    },
    cta: { label: "Explore Perkly", href: "https://perkly.bpulse.dev/", external: true },
    views: [
      {
        id: "extension",
        label: "Extension",
        src: "/products/perkly/extension.webp",
        alt: "Perkly extension page: a labelled illustration of the companion, early access, permissions storage and activeTab, site access limited to Perkly's own site.",
      },
      {
        id: "how",
        label: "How it works",
        src: "/products/perkly/how.webp",
        alt: "Perkly how-it-works page: seven steps, with a note that the extension is in early access, not on the Chrome Web Store, and withdrawals are not open.",
      },
      {
        id: "home",
        label: "Home",
        src: "/products/perkly/home.webp",
        alt: "Perkly public marketing page, captured as published. The page itself says the film is an illustration and that Perkly is in early access, not on the Chrome Web Store.",
      },
    ],
    mobile: {
      src: "/products/perkly/mobile.webp",
      alt: "Perkly extension page on a phone, captured from the public site.",
    },
    chips: ["Early access", "Marketing site live", "Not on the Chrome Web Store"],
    featuresTitle: "Inside the browser companion",
    features: [
      {
        name: "Improve",
        line: "Structure a better prompt with context, objective, constraints and the output you want. Runs in the browser.",
        tag: "Built, rule-based",
      },
      {
        name: "Learn",
        line: "Practical resources, terminology and professional learning. The public /learn page needs the database, which was unavailable when checked.",
        tag: "Library depends on the database",
      },
      {
        name: "Discover",
        line: "Optional, labelled sponsored content when a campaign is funded. Sponsorship stays off until a member chooses it.",
        tag: "Simulated until commercial gates close",
      },
      {
        name: "Rewards",
        line: "A history of eligible rewards. Real payments and withdrawals are not open.",
        tag: "Not payable yet",
      },
    ],
    notClaimed: [
      "Perkly does not detect that an AI is thinking, and it does not read prompts from third-party websites.",
      "The current extension is limited to Perkly's own demonstration surface. It is not on the Chrome Web Store.",
      "The 50 / 40 / 10 split is a proposed allocation of eligible sponsor-funded amounts, not a guaranteed income or an available withdrawal.",
    ],
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web, Chrome",
    related: ["/work/perkly", "/technologies"],
    brand: { accent: "#2448ff", mark: "PerklyMark" },
    capabilities: ["ai", "saas", "security", "architecture"],
  }),
];

/** What the product sites themselves mark as unfinished. */
export const productsAhead = [
  { product: "Clipdesk", label: "Preview", line: "Shorts and the macOS desktop app" },
  { product: "Clipdesk", label: "Planned", line: "Windows, signed installers and automatic publishing" },
  { product: "Relay", label: "Coming soon", line: "Pro and Team plans" },
  { product: "Kept", label: "Later", line: "Paid plans, after early access" },
  { product: "Perkly", label: "In development", line: "Chrome Web Store listing, production database, real payments" },
];

export function productBySlug(slug: string) {
  return products.find((p) => p.slug === slug) ?? null;
}

export function productPath(slug: string) {
  return `/products/${slug}`;
}

export function productView(product: Product, id: string) {
  return product.views.find((view) => view.id === id) ?? product.views[0];
}

export function productCta(product: Product): ProductCta {
  if (product.site.available && product.cta.external) return product.cta;
  return {
    label: `Read about ${product.name}`,
    href: productPath(product.slug),
    external: false,
  };
}

/** Public standing for a studio product, taken from the product registry. */
export function studioKindLabel(id: string, kind: string, fallback: string) {
  const product = productBySlug(id);
  if (kind === "studio" && product) {
    return `Studio product · ${releaseLabel[product.release]}`;
  }
  return kind === "studio" ? `Studio product · ${fallback}` : fallback;
}
