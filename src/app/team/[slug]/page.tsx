import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfilePageJsonLd, BreadcrumbJsonLd } from "@/lib/JsonLd";
import { specialists, findSpecialist } from "@/content/specialists";
import { metadataFor, personSeo } from "@/content/seo-copy";
import { socialLinks } from "@/components/pulse/people/data";
import { brand } from "@/config/brand";
import { ProfilePage } from "@/components/pulse/people2/ProfilePage";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export async function generateStaticParams() {
  return specialists.map((s) => ({ slug: s.id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const specialist = findSpecialist(slug);
  if (!specialist) notFound();
  return metadataFor(`/team/${specialist.id}`, {
    image: `/team/${specialist.id}/opengraph-image`,
    type: "profile",
  });
}

export default async function SpecialistPage({ params }: Readonly<PageProps>) {
  const { slug } = await params;
  const specialist = findSpecialist(slug);
  if (!specialist) notFound();

  return (
    <>
      <ProfilePageJsonLd
        name={specialist.name}
        jobTitle={specialist.role}
        url={`${brand.url}/team/${specialist.id}`}
        sameAs={socialLinks(specialist).map((l) => l.url)}
        knowsAbout={specialist.focus}
        description={personSeo(specialist).description}
        personId={specialist.id}
      />
      <BreadcrumbJsonLd
        items={[
          { name: "People", url: `${brand.url}/team` },
          { name: specialist.name, url: `${brand.url}/team/${specialist.id}` },
        ]}
      />
      <TrackOnMount event="crew.opened" props={{ slug: specialist.id }} />
      <ProfilePage person={specialist} />
    </>
  );
}
