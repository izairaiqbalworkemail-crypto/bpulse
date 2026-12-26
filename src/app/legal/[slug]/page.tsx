import type { Metadata } from "next";
import { redirect,notFound } from "next/navigation";
import { buildMetadata, canonicalUrl } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import { getLegalDoc,publicDocument, publicDocuments, legalOwner } from "@/content/documents";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = publicDocument(slug);
  if (!doc) return {};
  return buildMetadata({
    title: doc.name,
    description: `${doc.lead} Maintained by ${legalOwner.name}.`,
    path: `/legal/${doc.slug}`,
  });
}

export async function generateStaticParams() {
  const slugs = new Set<string>();
  for (const { slug, aliases } of publicDocuments) {
    slugs.add(slug);
    for (const alias of aliases ?? []) slugs.add(alias);
  }
  return [...slugs].map((slug) => ({ slug }));
}

export default async function LegalDocPage({ params }: PageProps) {
  const { slug } = await params;
  const doc = publicDocument(slug);
  if (!doc && getLegalDoc(slug)) redirect("/legal");
  if (!doc) notFound();
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Legal", url: canonicalUrl("/legal") },
          { name: doc.name, url: canonicalUrl(`/legal/${doc.slug}`) },
        ]}
      />
      <LegalDocumentView doc={doc} />
    </>
  );
}
