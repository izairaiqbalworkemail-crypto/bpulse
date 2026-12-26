import type { Metadata } from "next";
import { metadataFor } from "@/content/seo-copy";
import { Hero } from "@/components/pulse/landing6/Hero";
import { heroFacts, heroOffer, plans } from "@/components/pulse/landing6/data";
import { Page } from "@/components/pulse/landing6/Shell";
import { EpisodesA } from "@/components/pulse/landing6/a/EpisodesA";
import { EpisodesB } from "@/components/pulse/landing6/b/EpisodesB";

/* The homepage: "Sketch to shipped", nine episodes. */
export const metadata: Metadata = metadataFor("/");

export default function Home() {
  const now = new Date();
  return (
    <Page>
      <Hero offer={heroOffer(now)} facts={heroFacts} plans={plans(now)} />
      <EpisodesA now={now} />
      <EpisodesB now={now} />
    </Page>
  );
}
