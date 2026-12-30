import Link from "next/link";
import { ProductLink } from "@/components/analytics/ProductLink";
import { Trail } from "@/components/Trail";
import { FeatureTiles, ProductStage } from "@/components/pulse/engage2/stage";
import {
  productCta,
  productPath,
  productsCheckedOn,
  releaseLabel,
  type Product,
} from "@/content/products";
import { getProject } from "@/content/projects";
import { ProductMark } from "./identity";
import s from "./detail.module.css";

export function ProductDetail({ product }: Readonly<{ product: Product }>) {
  const project = getProject(product.slug);
  const cta = productCta(product);

  return (
    <article className={s.page} data-tone={product.slug}>
      <header className={s.hero}>
        <div className={s.wrap}>
          <Trail
            items={[{ name: "Products", href: "/products" }, { name: product.name }]}
            path={productPath(product.slug)}
          />
          <p className={s.status}>{releaseLabel[product.release]}</p>
          <h1>
            <ProductMark slug={product.slug} />
            {product.name}
          </h1>
          <p className={s.line}>{product.description}</p>
          <p className={s.note}>{product.availability}</p>
          <div className={s.actions}>
            {cta.external ? (
              <ProductLink href={cta.href} className={s.primary}>
                {cta.label}
                <i aria-hidden="true">↗</i>
              </ProductLink>
            ) : (
              <Link href={cta.href} className={s.primary}>
                {cta.label}
              </Link>
            )}
            <Link href={`/work/${product.slug}`} className={s.ghost}>
              How we built it
            </Link>
          </div>
        </div>
      </header>
      <div className={s.wrap}>
        <ProductStage
          host={product.site.host}
          href={product.site.available ? product.site.href : productPath(product.slug)}
          views={product.views}
          mobile={product.mobile}
          checkedOn={productsCheckedOn}
          caption={product.site.available ? "The public site" : "Product illustration"}
        />
        <FeatureTiles title={product.featuresTitle} features={product.features} />
        <section className={s.why}>
          <h2>Why we are building it</h2>
          <p>{product.purpose}</p>
          <p>{project.outcome}</p>
        </section>
      </div>
    </article>
  );
}
