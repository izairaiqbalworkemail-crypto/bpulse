import type { Metadata } from "next";
import { IndustryIndex } from "@/components/pulse/discover/IndustryIndex";
import { publishedIndustries } from "@/content/knowledge";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { CollectionPageJsonLd } from "@/lib/JsonLd";

export const metadata: Metadata = metadataFor("/industries");

/** The launch offer has an end date, so the closing band is refreshed hourly. */
export const revalidate = 3600;

export default function IndustriesPage() {
  return (
    <>
      {/* The pages listed are the ones this index links to. */}
      <CollectionPageJsonLd
        name={seoCopy["/industries"].h1}
        description={seoCopy["/industries"].description}
        path="/industries"
        items={publishedIndustries.map((industry) => ({
          name: industry.name,
          url: industry.href,
        }))}
      />
      <IndustryIndex now={new Date()} />
    </>
  );
}
