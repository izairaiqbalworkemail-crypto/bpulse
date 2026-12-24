import type { Metadata } from "next";
import { CollectionPageJsonLd } from "@/lib/JsonLd";
import { capabilities } from "@/content/capabilities";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { CapabilityMap } from "@/components/pulse/caps2/CapabilityMap";

export const metadata: Metadata = metadataFor("/missions");

export default function CapabilitiesPage() {
  return (
    <>
      <CollectionPageJsonLd
        name={seoCopy["/missions"].h1}
        description={seoCopy["/missions"].description}
        path="/missions"
        items={capabilities.map((c) => ({ name: c.need, url: c.href, description: c.involves }))}
      />
      <CapabilityMap />
    </>
  );
}
