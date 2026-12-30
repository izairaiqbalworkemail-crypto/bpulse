import type { Metadata } from "next";
import { Trail } from "@/components/Trail";
import { ProjectCover } from "@/components/pulse/Poster";
import { getProject } from "@/content/projects";
import services from "@/components/pulse/services4/s4.module.css";
import work from "@/components/pulse/work4/w4.module.css";
import Link from "next/link";
import { ProductLink } from "@/components/analytics/ProductLink";
import { Page } from "@/components/pulse/engage2/parts";
import { Closing } from "@/components/pulse/pricing2/parts";
import { ReleaseBadge } from "@/components/pulse/products/ReleaseBadge";
import { SymbolIcon } from "@/components/pulse/products/SymbolIcon";
import { productCta, productPath, products, type Product } from "@/content/products";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { CollectionPageJsonLd, SoftwareApplicationJsonLd } from "@/lib/JsonLd";
import s from "./products.module.css";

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
          url={product.site.available ? product.site.href : productPath(product.slug)}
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
        <section
          className={`${services.page} ${services.hero} ${s.portfolio}`}
          aria-labelledby="products-heading"
        >
          <div className={services.shell}>
            <Trail items={[{ name: "Products" }]} path="/products" />
            <h1 className={services.h1} id="products-heading">
              Our <em>products.</em>
            </h1>
            <div className={services.intro}>
              <p className={services.sentence}>
                Explore the tools we build for sales, project delivery, video creation and learning.
              </p>
              <fieldset className={work.switch}>
                <legend className="bp-sr">Product view</legend>
                {["Gallery", "Compare"].map((view) => (
                  <label key={view} className={`${work.switchBtn} ${s.option}`}>
                    <input
                      className="bp-sr"
                      type="radio"
                      name="view"
                      value={view}
                      defaultChecked={view === "Gallery"}
                    />
                    <SymbolIcon name={view === "Gallery" ? "grid" : "compare"} />
                    {view}
                  </label>
                ))}
              </fieldset>
            </div>
            <div className={s.grid}>
              {products.map((product) => (
                <Cover key={product.slug} product={product} />
              ))}
            </div>
          </div>
        </section>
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

function Cover({ product }: { product: Product }) {
  const { slug, name, spotlight, release } = product;
  const cta = productCta(product);
  return (
    <article className={s.card} id={slug}>
      <div className={s.art}>
        <ProjectCover project={getProject(slug)} />
      </div>
      <div className={s.copy}>
        <ReleaseBadge release={release} className={s.status} />
        <h2>{name}</h2>
        <p>{spotlight.caption}</p>
      </div>
      <dl className={s.specs}>
        <div>
          <dt>Platform</dt>
          <dd>{product.operatingSystem}</dd>
        </div>
        <div>
          <dt>Access</dt>
          <dd>{spotlight.access}</dd>
        </div>
      </dl>
      <div className={s.actions}>
        <Link className={`bp-btn bp-btn-pulse ${s.explore}`} href={productPath(slug)}>
          Explore<span className="bp-sr"> {name}</span>
          <span className="bp-btn-arrow" aria-hidden="true">
            →
          </span>
        </Link>
        {cta.external && (
          <ProductLink href={cta.href} className={`${work.site} ${s.site}`}>
            Visit site<span className="bp-sr"> for {name}</span> <SymbolIcon name="out" />
          </ProductLink>
        )}
      </div>
    </article>
  );
}
