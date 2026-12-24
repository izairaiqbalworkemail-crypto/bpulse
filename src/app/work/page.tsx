import type { Metadata } from "next";
import { CollectionPageJsonLd } from "@/lib/JsonLd";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { projects } from "@/content/projects";
import { WorkCatalog, readFilters } from "@/components/pulse/work2/WorkCatalog";

export const metadata: Metadata = metadataFor("/work");

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function WorkPage({ searchParams }: Props) {
  return (
    <>
      <CollectionPageJsonLd
        name={seoCopy["/work"].h1}
        description={seoCopy["/work"].description}
        path="/work"
        items={projects.map((p) => ({ name: p.name, url: `/work/${p.id}`, description: p.scope }))}
      />
      <WorkCatalog filters={readFilters(await searchParams)} />
    </>
  );
}
