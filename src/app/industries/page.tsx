import type { Metadata } from "next";
import { IndustryIndex } from "@/components/pulse/discover/IndustryIndex";
import { metadataFor } from "@/content/seo-copy";

export const metadata: Metadata = metadataFor("/industries");

/** The launch offer has an end date, so the closing band is refreshed hourly. */
export const revalidate = 3600;

export default function IndustriesPage() {
  return <IndustryIndex now={new Date()} />;
}
