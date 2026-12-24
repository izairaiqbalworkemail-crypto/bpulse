import type { Metadata } from "next";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { brand } from "@/config/brand";
import { AboutPage } from "@/components/pulse/about2/AboutPage";

export const metadata: Metadata = metadataFor("/about");

export default function AboutRoute() {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: "About", url: `${brand.url}/about` }]} />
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
