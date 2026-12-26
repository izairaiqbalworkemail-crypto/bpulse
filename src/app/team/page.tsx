import type { Metadata } from "next";
import { CollectionPageJsonLd } from "@/lib/JsonLd";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { directory, discipline } from "@/components/pulse/people/portfolio";
import { PeoplePage } from "@/components/pulse/team4/PeoplePage";

export const metadata: Metadata = metadataFor("/team");

type Query = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function TeamRoute({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (typeof value === "string") params.set(key, value);
  const search = params.size ? "?" + params.toString() : "";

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
      <PeoplePage search={search} />
    </>
  );
}
