import { technologyCard } from "@/lib/social-card";
import { findTechnology, publishedTechnologies } from "@/content/knowledge";
import { notFound } from "next/navigation";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return publishedTechnologies.map((t) => t.id).map((slug) => ({ slug }));
}

export default async function SocialImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const technology = findTechnology(slug);
  if (!technology) notFound();
  return technologyCard(technology);
}
