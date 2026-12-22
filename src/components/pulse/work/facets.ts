/**
 * Discovery facets for the nine case studies.
 *
 * Nothing here is new information. Every value restates words already in
 * src/content/lots.ts, src/content/catalogue.ts or a credited person's entry
 * in src/content/specialists.ts, and the comment beside it names the field.
 * Where the content is silent on a facet, the list is empty: a project is
 * left out of a filter sooner than guessed into it.
 */

export type FacetId = "industry" | "technology" | "platform" | "contribution";

export type Facets = Record<FacetId, string[]>;

export const facetGroups: { id: FacetId; label: string }[] = [
  { id: "industry", label: "Industry" },
  { id: "technology", label: "Technology" },
  { id: "platform", label: "Platform" },
  { id: "contribution", label: "Contribution" },
];

export const facets: Record<string, Facets> = {
  sully: {
    // title: "AI employee platform for hospitals"
    industry: ["Healthcare"],
    technology: [
      "AI", // detail: "model fine-tuning"; NajiUllah's line: "RAG and eval layers"
      "AWS", // Hassan's line: "pipelines and AWS infrastructure"
    ],
    // Content does not say which platforms it runs on.
    platform: [],
    contribution: [
      "AI engineering", // NajiUllah's line: "Built the RAG and eval layers"
      "Architecture", // Zaira's line: "Owned full-stack architecture"
      "Frontend", // Suhaib's line: "features and UX flows"; detail: "clinical dashboards"
      "Infrastructure", // Hassan's line: "pipelines and AWS infrastructure"
      "Integrations", // highlights: "EHR integrations"
      "Ongoing ownership", // dataLines Status: "Ongoing product ownership"
    ],
  },
  deepidv: {
    industry: [
      "Identity verification", // summary: "A verification platform spanning KYC, liveness…"
      "Compliance", // dataLines Constraint: "agentic compliance"
    ],
    technology: [
      "AI", // detail: "Agentic compliance suite"; highlights: "deepfake defense"
      "AWS", // detail: "AWS ownership"
      "n8n", // detail: "n8n automation"
      "Shopify", // detail: "Shopify integrations"
    ],
    platform: [],
    contribution: [
      "AI engineering", // NajiUllah's line: "agentic fraud and verification agents"
      "Architecture", // Zaira's line: "Led architecture for the … verification platform"
      "Infrastructure", // Hassan's line: "compliance-grade infrastructure and monitoring"
      "Integrations", // detail: "n8n automation, Shopify integrations"
      "Ongoing ownership", // dataLines Status: "Ongoing product ownership"
    ],
  },
  myusta: {
    // title: "Tradesperson marketplace for Albania"
    industry: ["Marketplaces"],
    // No stack is published for this project.
    technology: [],
    platform: [
      "iOS + Android", // dataLines Platform: "iOS + Android"
      "Web", // outcome: "delivered web and mobile"
    ],
    contribution: [
      "Full product build", // catalogue lotEntryState: "from blank canvas"; Aneeb's line: "Built the two-sided … marketplace"
      "Frontend", // Suhaib's line: "Delivered frontend work"
    ],
  },
  "mythos-archive": {
    // title: "Interactive archive, grounded in verified sources"
    industry: ["History & archives"],
    // summary: "AI storytelling and archive experience"
    technology: ["AI"],
    // dataLines Scope: "interactive web experience"
    platform: ["Web"],
    contribution: [
      "Full product build", // catalogue lotEntryState: "from blank canvas"
      "Architecture", // Fizza's line: "Architecture and discovery sprint"
      "AI engineering", // NajiUllah's line: "Shipped AI storytelling"
    ],
  },
  wearmeout: {
    // title: "AI custom t-shirt platform"
    industry: ["Custom apparel"],
    technology: [
      "AI", // title; Fizza's line: "AI image pipeline"
      "React", // dataLines Platform: "Firebase · React"
      "Firebase", // dataLines Platform: "Firebase · React"
    ],
    // The Platform line names the stack, not where the product runs.
    platform: [],
    contribution: [
      "Frontend", // dataLines Scope: "frontend + production"
      "Backend", // Fizza's line: "Backend for an AI custom t-shirt platform"
      "Production readiness", // summary: "Frontend delivery and production readiness"
    ],
  },
  fullscript: {
    // title: "Healthcare product workflows for supplements and labs"
    industry: ["Healthcare"],
    // dataLines Stack: "React · Node.js · Healthcare APIs"
    technology: ["React", "Node.js"],
    platform: [],
    contribution: [
      "Product workflows", // dataLines Scope: "product workflows"
      "Integrations", // outcome: "with lab integration and adherence tracking"
    ],
  },
  sba504: {
    // summary: "SBA 504 loan information hub for small-business owners"
    industry: ["Small-business lending"],
    // dataLines Stack: "Astro · Sanity · Vercel"
    technology: ["Astro", "Sanity", "Vercel"],
    // Fizza's line: "SBA 504 loan site"
    platform: ["Web"],
    contribution: [
      "Full product build", // catalogue lotEntryState: "from blank canvas"
      "SEO & lead capture", // outcome: "full technical SEO, lead capture"
    ],
  },
  evidero: {
    // summary: "digital evidence in legal and compliance contexts"
    industry: ["Legal", "Compliance"],
    // dataLines Stack: "React · Node.js · PostgreSQL"
    technology: ["React", "Node.js", "PostgreSQL"],
    platform: [],
    contribution: [
      "Frontend", // outcome: "presentation layer"
      "Product workflows", // outcome: "complete user workflows"
    ],
  },
  clearance: {
    // dataLines Scope: "AI pipeline + compliance"
    industry: ["Compliance"],
    technology: [
      "AI", // title: "AI-powered clearance automation platform"
      "Python", // dataLines Stack: "Python · React · AWS"
      "React",
      "AWS",
    ],
    platform: [],
    contribution: [
      "AI engineering", // dataLines Scope: "AI pipeline + compliance"
      "Production readiness", // outcome: "compliance paths and release hardening completed"
    ],
  },
};

const none: Facets = { industry: [], technology: [], platform: [], contribution: [] };

export function facetsOf(slug: string): Facets {
  return facets[slug] ?? none;
}
