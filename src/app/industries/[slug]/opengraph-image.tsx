import { industryCard } from "@/lib/social-card";
import { findIndustry, publishedIndustries } from "@/content/knowledge";
import { notFound } from "next/navigation";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return publishedIndustries.map((i) => i.id).map((slug) => ({ slug }));
}

export default async function SocialImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const industry = findIndustry(slug);
  if (!industry) notFound();
  return industryCard(industry);
}
