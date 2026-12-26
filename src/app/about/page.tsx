import type { Metadata } from "next";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { AboutPage } from "@/components/pulse/company4/AboutPage";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = metadataFor("/about");

export default function AboutRoute() {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: "About", url: canonicalUrl("/about") }]} />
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
