import type { Metadata } from "next";
import { WebPageJsonLd } from "@/lib/JsonLd";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { AboutPage } from "@/components/pulse/company4/AboutPage";

export const metadata: Metadata = metadataFor("/about");

export default function AboutRoute() {
  return (
    <>
      <WebPageJsonLd
        name={seoCopy["/about"].h1}
        description={seoCopy["/about"].description}
        path="/about"
        type="AboutPage"
      />
      <AboutPage />
    </>
  );
}
