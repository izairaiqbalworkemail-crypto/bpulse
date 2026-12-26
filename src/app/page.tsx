import type { Metadata } from "next";
import { metadataFor } from "@/content/seo-copy";
import { Landing } from "@/components/pulse/landing7/Landing";

/* The homepage: built around the free read. */
export const metadata: Metadata = metadataFor("/");

export default function Home() {
  return <Landing now={new Date()} />;
}
