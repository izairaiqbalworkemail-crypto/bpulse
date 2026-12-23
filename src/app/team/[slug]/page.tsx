import "@/app/pulse-portfolios.css";
import "@/app/pulse-people.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { PersonJsonLd, BreadcrumbJsonLd } from "@/lib/JsonLd";
import { specialists, findSpecialist } from "@/content/specialists";
import { socialLinks } from "@/components/pulse/people/data";
import { brand } from "@/config/brand";
import { Profile } from "@/components/pulse/people/Profile";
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
  return buildMetadata({
    title: specialist.name,
    description: specialist.bio,
    image: `/team/${specialist.id}/opengraph-image`,
    path: `/team/${specialist.id}`,
  });
}

export default async function SpecialistPage({ params }: Readonly<PageProps>) {
  const { slug } = await params;
  const specialist = findSpecialist(slug);
  if (!specialist) notFound();

  return (
    <>
      <PersonJsonLd
        name={specialist.name}
        jobTitle={specialist.role}
        url={`${brand.url}/team/${specialist.id}`}
        sameAs={socialLinks(specialist).map((l) => l.url)}
        knowsAbout={specialist.focus}
      />
      <BreadcrumbJsonLd
        items={[
          { name: "People", url: `${brand.url}/team` },
          { name: specialist.name, url: `${brand.url}/team/${specialist.id}` },
        ]}
      />
      <TrackOnMount event="crew.opened" props={{ slug: specialist.id }} />
      <Profile person={specialist} />
    </>
  );
}
