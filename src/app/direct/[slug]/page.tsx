import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { directSeo } from "@/content/seo-copy";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { DirectPage } from "@/components/pulse/direct5/DirectPage";
import { brand } from "@/config/brand";
import { specialists, getSpecialist } from "@/content/specialists";
import { firstName } from "@/lib/lot-trace";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return specialists.map((person) => ({ slug: person.id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const person = specialists.find((item) => item.id === slug);
  if (!person) return {};
  const copy = directSeo(person);
  return buildMetadata({
    title: copy.title,
    description: copy.description,
    path: `/direct/${person.id}`,
  });
}

export default async function DirectConversationPage({ params }: PageProps) {
  const { slug } = await params;
  const person = specialists.find((item) => item.id === slug);
  if (!person) notFound();
  const specialist = getSpecialist(slug);
  const first = firstName(specialist.name);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Direct", url: `${brand.url}/direct` },
          { name: first, url: `${brand.url}/direct/${specialist.id}` },
        ]}
      />
      <DirectPage person={specialist} />
    </>
  );
}
