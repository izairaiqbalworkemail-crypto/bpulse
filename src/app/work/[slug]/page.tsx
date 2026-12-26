import { notFound } from "next/navigation";
import { BreadcrumbJsonLd, ProjectStudyJsonLd, SoftwareApplicationJsonLd } from "@/lib/JsonLd";
import { productBySlug } from "@/content/products";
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
  const product = productBySlug(p.id);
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
      {product ? (
        <SoftwareApplicationJsonLd
          slug={product.slug}
          name={product.name}
          description={product.line}
          url={product.site.href}
          applicationCategory={
            product.slug === "clipdesk" ? "MultimediaApplication" : "BusinessApplication"
          }
          operatingSystem={product.slug === "clipdesk" ? "macOS" : "Web"}
          image={product.views[0]?.src}
          screenshot={product.views.map((view) => view.src)}
          authorId={p.contributions[0]?.personId}
          offers={{
            price: 0,
            priceCurrency: "USD",
            description:
              product.slug === "relay"
                ? "Free plan, no card required. Pro and Team plans are listed as coming soon."
                : "Free and MIT licensed.",
          }}
          license={
            product.slug === "clipdesk" ? "https://opensource.org/licenses/MIT" : undefined
          }
          codeRepository={
            product.slug === "clipdesk"
              ? "https://github.com/aneebiqbal/dare-engine"
              : undefined
          }
        />
      ) : null}
      <TrackOnMount event="lot.opened" props={{ slug: p.id }} />
      <ProjectView project={p} />
    </>
  );
}
