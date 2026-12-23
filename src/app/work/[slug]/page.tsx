import "@/app/pulse-work.css";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd, JsonLdScript } from "@/lib/JsonLd";
import { projects, findProject } from "@/content/projects";
import { brand } from "@/config/brand";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";
import { CasePage } from "@/components/pulse/work/CasePage";
import { studyType } from "@/components/pulse/work/data";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.id }));
}
export async function generateMetadata({ params }: Props) {
  const p = findProject((await params).slug);
  if (!p) notFound();
  return buildMetadata({
    title: `${p.name} · ${studyType[p.kind]}`,
    description: p.scope,
    path: `/work/${p.id}`,
    image: `/work/${p.id}/opengraph-image`,
  });
}
export default async function LotPage({ params }: Props) {
  const p = findProject((await params).slug);
  if (!p) notFound();
  const url = `${brand.url}/work/${p.id}`;
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Work", url: brand.url + "/work" },
          { name: p.name, url },
        ]}
      />
      <JsonLdScript
        data={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: p.name,
          description: p.scope,
          url,
          genre: studyType[p.kind],
          keywords: p.technologies,
          image: url + "/opengraph-image",
          contributor: p.contributions.map((c) => ({
            "@type": "Person",
            url: brand.url + "/team/" + c.personId,
          })),
        }}
      />
      <TrackOnMount event="lot.opened" props={{ slug: p.id }} />
      <CasePage project={p} />
    </>
  );
}
