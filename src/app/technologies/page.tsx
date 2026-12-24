import type { Metadata } from "next";
import { TechnologyIndex } from "@/components/pulse/discover/TechnologyIndex";
import { metadataFor } from "@/content/seo-copy";

export const metadata: Metadata = metadataFor("/technologies");

/** The launch offer has an end date, so the closing band is refreshed hourly. */
export const revalidate = 3600;

export default function TechnologiesPage() {
  return <TechnologyIndex now={new Date()} />;
}
