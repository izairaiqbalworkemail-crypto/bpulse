import type { Metadata } from "next";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { Landing } from "@/components/pulse/landing7/Landing";
import { WebPageJsonLd } from "@/lib/JsonLd";

/* The homepage: built around the free read. */
export const metadata: Metadata = metadataFor("/");

export default function Home() {
  return (
    <>
      <WebPageJsonLd
        name={seoCopy["/"].h1}
        description={seoCopy["/"].description}
        path="/"
      />
      <Landing now={new Date()} />
    </>
  );
}
