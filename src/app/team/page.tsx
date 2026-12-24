import type { Metadata } from "next";
import { CollectionPageJsonLd } from "@/lib/JsonLd";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { directory, discipline } from "@/components/pulse/people/portfolio";
import { TeamPage } from "@/components/pulse/people2/TeamPage";

export const metadata: Metadata = metadataFor("/team");

export default function TeamRoute() {
  return (
    <>
      <CollectionPageJsonLd
        name={seoCopy["/team"].h1}
        description={seoCopy["/team"].description}
        path="/team"
        items={directory.map((person) => ({
          name: person.name,
          url: `/team/${person.id}`,
          description: discipline(person),
        }))}
      />
      <TeamPage />
    </>
  );
}
