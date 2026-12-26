import {
  closeRange,
  ladderPrices,
  standingRange,
} from "@/content/ladder";

export const brand = {
  name: "bpulse",
  legalName: "Breakthrough Pulse",
  tagline: "We finish what starts.",
  /** Channel positioning. */
  positioning: "Technology. Tested Differently.",
  description:
    "Independent engineering studio in Lahore for AI, web and mobile products. Explore work, specialist profiles and project options.",
  url: "https://www.bpulse.dev",
  logo: "/logo.png",
  ogImage: "/bpulse-brand/identity/bpulse-social-card-1200x630.png",
  profile: "/icon.svg",
  cover: "/bpulse-brand/identity/bpulse-linkedin-cover-1584x396.png",
  assets: {
    markDark: "/bpulse-brand/identity/bpulse-mark.svg",
    markLight: "/bpulse-brand/identity/bpulse-mark.svg",
    markMono: "/bpulse-brand/identity/bpulse-mark.svg",
    lockupDark: "/bpulse-brand/identity/bpulse-lockup-dark.svg",
    lockupLight: "/bpulse-brand/identity/bpulse-lockup-light.svg",
    icon: "/icon.svg",
    favicon: "/icon.svg",
    og: "/bpulse-brand/identity/bpulse-social-card-1200x630.png",
  },

  address: {
    street: "Lahore",
    region: "Punjab",
    country: "PK",
    countryName: "Pakistan",
  },

  contact: {
    email: "contact@bpulse.dev",
  },

  /** Confirmed public profiles only. */
  profiles: ["https://www.linkedin.com/company/breakthroughpulse/"],

  capabilities: [
    { name: "Integration", slug: "integration" },
    { name: "Delivery", slug: "delivery" },
    { name: "Intelligence", slug: "intelligence" },
  ],

  offers: {
    read: {
      name: "The Read",
      price: ladderPrices.read,
      currency: "USD",
      duration: "one business day",
      description:
        "A written read of what you described. Free. Nothing on it asks for a meeting.",
    },
    session: {
      name: "The Session",
      price: ladderPrices.session,
      currency: "USD",
      duration: "ninety minutes",
      description:
        "A senior engineer on your actual problem. Written scope and a range. Credited against anything you buy in 30 days.",
    },
    check: {
      name: "The Check",
      price: ladderPrices.check,
      currency: "USD",
      duration: "5 business days",
      description:
        "Verdict of keep, repair or rebuild. Credited in full against a build in 30 days.",
    },
    slice: {
      name: "The First Slice",
      price: ladderPrices.slice,
      currency: "USD",
      duration: "two weeks",
      description:
        "One thing that works, in production, that you can show someone. A beginning, not a finish.",
    },
    close: {
      name: "The Close",
      priceRange: closeRange,
      description: "Fixed scope agreed in writing before any code.",
    },
    standing: {
      name: "Standing",
      priceRange: standingRange,
      description: "After launch, until you do not need us.",
    },
  },
} as const;
