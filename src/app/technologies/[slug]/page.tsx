import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TechnologyPage } from "@/components/pulse/discover/TechnologyPage";
import { technologyCopy } from "@/content/discover";
import { findTechnology, publishedTechnologies } from "@/content/knowledge";
import { technologySeo } from "@/content/seo-copy";
import { buildMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
/** The launch offer has an end date, so the price line is refreshed hourly. */
export const revalidate = 3600;

export function generateStaticParams() {
  return publishedTechnologies.map((technology) => ({ slug: technology.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const technology = findTechnology(slug);
  const copy = technologyCopy[slug];
  if (!technology || !copy) return notFound();
  const seo = technologySeo(technology);
  return buildMetadata({
    title: seo.title,
    description: seo.description,
    path: technology.href,
  });
}

export default async function TechnologyRoute({ params }: Props) {
  const { slug } = await params;
  const technology = findTechnology(slug);
  if (!technology || !technologyCopy[slug]) notFound();
  return <TechnologyPage technology={technology} now={new Date()} />;
}
