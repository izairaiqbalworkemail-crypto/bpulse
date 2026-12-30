import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PerklyPage } from "@/components/pulse/products/PerklyPage";
import { ProductDetail } from "@/components/pulse/products/ProductDetail";
import { productBySlug, productPath, products } from "@/content/products";
import { metadataFor, seoFor } from "@/content/seo-copy";
import { BreadcrumbJsonLd, SoftwareApplicationJsonLd } from "@/lib/JsonLd";
import { brand } from "@/config/brand";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!productBySlug(slug) || !seoFor(productPath(slug))) notFound();
  return metadataFor(productPath(slug));
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = productBySlug(slug);
  if (!product) notFound();
  const path = productPath(product.slug);
  const url = `${brand.url}${path}`;

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Products", url: `${brand.url}/products` },
          { name: product.name, url },
        ]}
      />
      <SoftwareApplicationJsonLd
        slug={product.slug}
        name={product.name}
        description={product.description}
        url={product.site.available ? product.site.href : url}
        applicationCategory={product.applicationCategory}
        operatingSystem={product.operatingSystem}
        image={product.views[0]?.src}
        screenshot={product.views.map((view) => view.src)}
        offers={product.offers}
        license={product.license}
        codeRepository={product.codeRepository}
      />
      {product.slug === "perkly" ? <PerklyPage /> : <ProductDetail product={product} />}
    </>
  );
}
