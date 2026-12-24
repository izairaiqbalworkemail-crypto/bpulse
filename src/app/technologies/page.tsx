import type { Metadata } from "next";
import { TechnologyIndex } from "@/components/pulse/discover/TechnologyIndex";
import { publishedTechnologies } from "@/content/knowledge";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { CollectionPageJsonLd } from "@/lib/JsonLd";

export const metadata: Metadata = metadataFor("/technologies");

/** The launch offer has an end date, so the closing band is refreshed hourly. */
export const revalidate = 3600;

export default function TechnologiesPage() {
  return (
    <>
      {/* The pages listed are the ones this index links to. */}
      <CollectionPageJsonLd
        name={seoCopy["/technologies"].h1}
        description={seoCopy["/technologies"].description}
        path="/technologies"
        items={publishedTechnologies.map((technology) => ({
          name: technology.name,
          url: technology.href,
        }))}
      />
      <TechnologyIndex now={new Date()} />
    </>
  );
}
