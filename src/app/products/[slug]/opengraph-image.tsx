import { notFound } from "next/navigation";
import { productBySlug, products } from "@/content/products";
import { findProject } from "@/content/projects";
import { projectCard } from "@/lib/social-card";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export default async function SocialImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = productBySlug(slug);
  const project = product ? findProject(product.slug) : undefined;
  if (!project) notFound();
  return projectCard(project);
}
