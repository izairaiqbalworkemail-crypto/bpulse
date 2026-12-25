import { notFound } from "next/navigation";
import { BreadcrumbJsonLd, ProjectStudyJsonLd } from "@/lib/JsonLd";
import { projects, findProject } from "@/content/projects";
import { industryForProject } from "@/content/knowledge";
import { metadataFor, projectSeo } from "@/content/seo-copy";
import { brand } from "@/config/brand";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";
import { ProjectPage as ProjectView } from "@/components/pulse/work4/ProjectPage";
import { studyType } from "@/components/pulse/work/data";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.id }));
}
export async function generateMetadata({ params }: Props) {
  const p = findProject((await params).slug);
  if (!p) notFound();
  return metadataFor(`/work/${p.id}`, {
    type: "article",
  });
}
export default async function ProjectPage({ params }: Props) {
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
      {/* A study names the studio as publisher of the write-up, never as the maker. */}
      <ProjectStudyJsonLd
        name={p.name}
        description={projectSeo(p).description}
        path={`/work/${p.id}`}
        genre={studyType[p.kind]}
        studioOwned={p.kind === "studio"}
        industry={industryForProject(p)?.name}
        technologies={p.technologies}
        image={`/work/${p.id}/opengraph-image`}
        contributorIds={p.contributions.map((c) => c.personId)}
      />
      <TrackOnMount event="lot.opened" props={{ slug: p.id }} />
      <ProjectView project={p} />
    </>
  );
}
