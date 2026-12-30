import type { Metadata } from "next";
import Link from "next/link";
import { Closing } from "@/components/pulse/pricing2/parts";
import { Page } from "@/components/pulse/engage2/parts";
import { ProductMark } from "@/components/pulse/products/identity";
import { Showcase } from "./showcase";
import s from "./products.module.css";
import { technologyHref } from "@/content/knowledge";
import {
  productCta,
  productPath,
  products,
  productsAhead,
  productsCheckedOn,
  type Product,
  releaseLabel,
} from "@/content/products";
import { getProject } from "@/content/projects";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { Trail } from "@/components/Trail";
import { CollectionPageJsonLd, SoftwareApplicationJsonLd } from "@/lib/JsonLd";

export const metadata: Metadata = metadataFor("/products");

const action = { href: "/read", label: "Get a free project review" };

export default function ProductsPage() {
  return (
    <>
      <CollectionPageJsonLd
        name={seoCopy["/products"].h1}
        description={seoCopy["/products"].description}
        path="/products"
        items={products.map((product) => ({
          name: product.name,
          url: productPath(product.slug),
          description: product.line,
        }))}
      />
      {products.map((product) => (
        <SoftwareApplicationJsonLd
          key={product.slug}
          slug={product.slug}
          name={product.name}
          description={product.line}
          url={
            product.site.available
              ? product.site.href
              : productPath(product.slug)
          }
          applicationCategory={product.applicationCategory}
          operatingSystem={product.operatingSystem}
          image={product.views[0]?.src}
          screenshot={product.views.map((view) => view.src)}
          authorId="aneeb"
          offers={product.offers}
          license={product.license}
          codeRepository={product.codeRepository}
        />
      ))}
      <Page>
        <div className="bp-shell">
          <Trail items={[{ name: "Products" }]} path="/products" />
          <Showcase
            checkedOn={productsCheckedOn}
            items={products.map((product) => ({
              slug: product.slug,
              name: product.name,
              ...product.spotlight,
              release: releaseLabel[product.release],
              cta: productCta(product),
              available: product.release === "generally-available",
              views: [
                ...product.views,
                { ...product.mobile, id: "mobile", label: "Mobile" },
              ],
              mark: <ProductMark slug={product.slug} />,
              details: <ProductDetails product={product} />,
            }))}
          />
        </div>
        <Closing
          id="products-close"
          title="What could we build for you?"
          href={action.href}
          label={action.label}
        />
      </Page>
    </>
  );
}

function ProductDetails({ product }: { product: Product }) {
  const project = getProject(product.slug);
  const ahead = productsAhead.filter((item) => item.product === product.name);

  return (
    <div className={s.details}>
      <p>{product.availability}</p>
      <div className={s.links}>
        <Link href={productPath(product.slug)}>Product page →</Link>
        <Link href={`/work/${product.slug}`}>How we built it →</Link>
      </div>
      <details>
        <summary>Features</summary>
        <ul>
          {product.features.map((feature) => (
            <li key={feature.name}>
              <strong>{feature.name}</strong> {feature.line}
              {feature.tag && <small>{feature.tag}</small>}
            </li>
          ))}
        </ul>
      </details>
      <details>
        <summary>How it works</summary>
        <p>{product.purpose}</p>
        <ol>
          {(project.walkthrough?.steps ?? product.verified).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </details>
      <details>
        <summary>Limits and upcoming releases</summary>
        <ul>
          {product.notClaimed.map((line) => (
            <li key={line}>{line}</li>
          ))}
          {ahead.map((item) => (
            <li key={item.line}>
              <strong>{item.label}</strong> {item.line}
            </li>
          ))}
        </ul>
      </details>
      <details>
        <summary>Technology and team</summary>
        <p>{product.role}</p>
        <div className={s.links}>
          {project.technologies.map((name) => {
            const href = technologyHref(name);
            return href ? (
              <Link key={name} href={href}>
                {name}
              </Link>
            ) : (
              <span key={name}>{name}</span>
            );
          })}
        </div>
      </details>
    </div>
  );
}
