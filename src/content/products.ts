/**
 * The two proprietary systems.
 *
 * These are internal tools, not products for sale. Nothing on this page is a
 * customer story, a success metric or a released public capability unless it is
 * marked as one. Where the record is silent, the page says so.
 */

export type ProductStatus = "internal" | "in development";

export const productStatusLabel: Record<ProductStatus, string> = {
  internal: "Internal · in use by the studio",
  "in development": "In development · not released",
};

export type Product = {
  slug: string;
  name: string;
  line: string;
  status: ProductStatus;
  /** What it is for, in one paragraph. */
  purpose: string;
  /** What is actually true today. */
  verified: string[];
  /** What we deliberately do not claim. */
  notClaimed: string[];
  /** Where it sits in the ecosystem. */
  role: string;
};

export const products: Product[] = [
  {
    slug: "relay",
    name: "Relay",
    line: "The acquisition system of record.",
    status: "internal",
    purpose:
      "Relay holds the commercial record: where an enquiry came from, who read it, what was said back, and what state the matter is in. It is the system the studio works from, not a dashboard for clients.",
    verified: [
      "It is the system of record for inbound enquiries and follow-up.",
      "It holds the state of a matter from first enquiry to a Close.",
      "It is internal. There is no client-facing surface and no public API.",
    ],
    notClaimed: [
      "We do not publish revenue, pipeline value or conversion rates from it.",
      "We do not claim it is a product you can buy.",
    ],
    role: "Acquisition and business development.",
  },
  {
    slug: "clipdesk",
    name: "Clipdesk",
    line: "Evidence-backed content, made and distributed.",
    status: "in development",
    purpose:
      "Clipdesk is the content side of the studio: turning finished work into published evidence. The intent is that what we publish is drawn from our own work rather than written to sound impressive.",
    verified: [
      "It is in development. There is no released public capability to point at.",
      "The publishing standard it serves is the one on this site: evidence first, no invented claims.",
    ],
    notClaimed: [
      "We do not claim released features, integrations or usage figures.",
      "We do not present it as a product for sale.",
    ],
    role: "Content creation and inbound demand.",
  },
];

export function productBySlug(slug: string): Product | null {
  return products.find((product) => product.slug === slug) ?? null;
}