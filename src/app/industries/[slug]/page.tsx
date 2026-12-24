import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IndustryPage } from "@/components/pulse/discover/IndustryPage";
import { industryCopy } from "@/content/discover";
import { findIndustry, publishedIndustries } from "@/content/knowledge";
import { industrySeo } from "@/content/seo-copy";
import { buildMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
/** The launch offer has an end date, so the price line is refreshed hourly. */
export const revalidate = 3600;

export function generateStaticParams() {
  return publishedIndustries.map((industry) => ({ slug: industry.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const industry = findIndustry(slug);
  const copy = industryCopy[slug];
  if (!industry || !copy) return notFound();
  const seo = industrySeo(industry);
  return buildMetadata({
    title: seo.title,
    description: seo.description,
    path: industry.href,
  });
}

export default async function IndustryRoute({ params }: Props) {
  const { slug } = await params;
  const industry = findIndustry(slug);
  if (!industry || !industryCopy[slug]) notFound();
  return <IndustryPage industry={industry} now={new Date()} />;
}
