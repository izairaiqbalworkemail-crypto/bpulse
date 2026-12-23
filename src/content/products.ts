import { getProject } from "./projects";
export const productStatusLabel = {
  internal: "Internal · studio use",
  "in development": "Desktop prototype · internal",
};
export type ProductStatus = keyof typeof productStatusLabel;
function product(
  slug: string,
  status: ProductStatus,
  role: string,
  notClaimed: string[]
) {
  const p = getProject(slug);
  return {
    slug,
    name: p.name,
    line: p.scope,
    purpose: p.challenge,
    verified: p.work,
    role,
    status,
    notClaimed,
  };
}
export type Product = ReturnType<typeof product>;
export const products = [
  product(
    "relay",
    "internal",
    "Business development · product owner Aneeb Iqbal",
    ["Outreach requires human approval.", "Relay is for internal use."]
  ),
  product(
    "clipdesk",
    "in development",
    "Research, recording and editorial production",
    [
      "A public release has yet to be confirmed.",
      "Device support is limited to the tested setup.",
    ]
  ),
];
export function productBySlug(slug: string) {
  return products.find((p) => p.slug === slug) ?? null;
}
