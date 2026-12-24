import { getProject } from "./projects";

/**
 * The studio's two public products. Everything here was read from the live
 * product sites (relay.bpulse.dev and clipdesk.bpulse.dev) on the date below.
 * Performance figures and plan limits are the products' own statements and are
 * worded as such. Screenshots under public/products are real captures.
 */
export const productsCheckedOn = "24 December 2026";
export const productsIntro =
  "Two products the studio designed, built and runs. Both are open to the public, shown here with real screenshots.";

export const productStatusLabel = {
  live: "Live · free plan open",
  beta: "Early beta · open source",
};
export type ProductStatus = keyof typeof productStatusLabel;
export type ProductView = { id: string; label: string; src: string; alt: string };
export type ProductFeature = { name: string; line: string; tag?: string };
type Extra = {
  status: ProductStatus;
  role: string;
  site: { href: string; host: string };
  views: ProductView[];
  mobile: { src: string; alt: string };
  chips: string[];
  featuresTitle: string;
  features: ProductFeature[];
  notClaimed: string[];
};

function product(slug: string, extra: Extra) {
  const p = getProject(slug);
  return {
    slug,
    name: p.name,
    line: p.scope,
    purpose: p.challenge,
    verified: p.work,
    ...extra,
  };
}
export type Product = ReturnType<typeof product>;

export const products = [
  product("relay", {
    status: "live",
    role: "Business development · product owner Aneeb Iqbal",
    site: { href: "https://relay.bpulse.dev/", host: "relay.bpulse.dev" },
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
  }),
  product("clipdesk", {
    status: "beta",
    role: "MIT licence · © 2026 Breakthrough Pulse",
    site: { href: "https://clipdesk.bpulse.dev/", host: "clipdesk.bpulse.dev" },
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
  }),
];

/** What the product sites themselves mark as unfinished. */
export const productsAhead = [
  { product: "Clipdesk", label: "Preview", line: "Shorts and the macOS desktop app" },
  { product: "Clipdesk", label: "Planned", line: "Windows, signed installers and automatic publishing" },
  { product: "Relay", label: "Coming soon", line: "Pro and Team plans" },
];

export function productBySlug(slug: string) {
  return products.find((p) => p.slug === slug) ?? null;
}
