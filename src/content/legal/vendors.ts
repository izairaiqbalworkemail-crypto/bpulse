/**
 * Named sub-processors. One list. Privacy, DPA, /legal/data, /security,
 * and the sub-processor document all read from here.
 *
 * Regions are stated as we can verify them. A region we have not recorded
 * is not invented.
 */
export const subProcessors = [
  {
    name: "Vercel",
    entity: "Vercel Inc.",
    role: "Hosting and edge for this site and serverless functions",
    region: "US-incorporated. Region is per project; not recorded as a single fixed region on this site.",
    data: "Site traffic, serverless logs, and whatever an intake request contains while it is being handled.",
  },
  {
    name: "Neon",
    entity: "Neon Inc.",
    role: "Managed Postgres for intake and application records",
    region: "US-incorporated. Region is fixed at project creation and cannot be changed later. The live project region must be written into Annex I before a DPA is executed.",
    data: "Intake submissions and stored application records when a database is configured.",
  },
  {
    name: "Upstash",
    entity: "Upstash Inc.",
    role: "Redis for rate limits and selected counters",
    region: "US-incorporated. Region not published as a single fixed location on this site.",
    data: "Request rate-limit keys and selected counters. Not a store of form answers.",
  },
  {
    name: "Resend",
    entity: "Resend Inc.",
    role: "Transactional email",
    region: "US-incorporated. Region not published as a single fixed location on this site.",
    data: "The email address and the contents of a filed intake, when delivery is configured.",
  },
  {
    name: "Google",
    entity: "Google LLC",
    role: "Google Analytics 4 for public page and studio-event measurement",
    region: "US-incorporated. Region not published as a single fixed location on this site.",
    data: "Page path without the query string, and selected events: generate_lead, project_request, tool_complete, product_click, contact_click. Measurement cookies only after analytics consent. No name, email, or brief text.",
  },
  {
    name: "Umami",
    entity: "Umami Cloud",
    role: "Cookieless public page analytics",
    region: "Region not published as a single fixed location on this site.",
    data: "Page path and a cookieless visit record. No name, email, or brief text.",
  },
  {
    name: "Cloudflare",
    entity: "Cloudflare, Inc.",
    role: "DNS and reverse proxy in front of the site",
    region: "US-incorporated. Region not published as a single fixed location on this site.",
    data: "Request metadata needed to proxy and protect the site. Cloudflare Web Analytics is not enabled in the site policy.",
  },
] as const;

export const vendorNames = subProcessors.map((row) => row.name);
