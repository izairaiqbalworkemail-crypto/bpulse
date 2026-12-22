import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@/app/pulse-work.css";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { lots, findLot } from "@/content/lots";
import { pageFrame } from "@/content/platform";
import { brand } from "@/config/brand";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";
import { CasePage } from "@/components/pulse/work/CasePage";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export async function generateStaticParams() {
  return lots.map((lot) => ({ slug: lot.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const lot = findLot(slug);
  if (!lot) notFound();
  return buildMetadata({
    title: lot.client,
    description: pageFrame.workSlug,
    path: `/work/${lot.slug}`,
  });
}

export default async function LotPage({ params }: Readonly<PageProps>) {
  const { slug } = await params;
  const lot = findLot(slug);
  if (!lot) notFound();

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Our work", url: `${brand.url}/work` },
          {
            name: lot.client,
            url: `${brand.url}/work/${lot.slug}`,
          },
        ]}
      />
      <TrackOnMount event="lot.opened" props={{ slug: lot.slug }} />
      <CasePage lot={lot} />
    </>
  );
}
