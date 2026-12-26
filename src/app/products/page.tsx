import type { Metadata } from "next";
import Link from "next/link";
import { ClipdeskMark, RelayMark } from "@/components/pulse/products/identity";
import { Closing, cx } from "@/components/pulse/pricing2/parts";
import p from "@/components/pulse/pricing2/p2.module.css";
import { Cross, Tick } from "@/components/pulse/engage2/art";
import { StickyBar } from "@/components/pulse/engage2/client";
import { Go, Page } from "@/components/pulse/engage2/parts";
import s from "@/components/pulse/engage2/e2.module.css";
import { FeatureTiles, ProductStage } from "@/components/pulse/engage2/stage";
import c from "@/components/pulse/engage2/stage.module.css";
import { technologyHref } from "@/content/knowledge";
import {
  productStatusLabel,
  products,
  productsAhead,
  productsCheckedOn,
  productsIntro,
} from "@/content/products";
import { getProject } from "@/content/projects";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { Trail } from "@/components/Trail";
import { CollectionPageJsonLd, SoftwareApplicationJsonLd } from "@/lib/JsonLd";

export const metadata: Metadata = metadataFor("/products");

const action = { href: "/read", label: "Get a free project review" };

function Mark({ slug }: Readonly<{ slug: string }>) {
  return slug === "relay" ? <RelayMark /> : <ClipdeskMark />;
}

export default function ProductsPage() {
  return (
    <>
      <CollectionPageJsonLd
        name={seoCopy["/products"].h1}
        description={seoCopy["/products"].description}
        path="/products"
        items={products.map((product) => ({
          name: product.name,
          url: `/work/${product.slug}`,
          description: product.line,
        }))}
      />
      {products.map((product) => (
        <SoftwareApplicationJsonLd
          key={product.slug}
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
          authorId="aneeb"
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
      ))}
    <Page>
      <section className={s.howHero} aria-labelledby="products-heading">
        <div className={cx("bp-shell", s.howGrid)}>
          <div className={s.howSay}>
            <Trail items={[{ name: "Products" }]} path="/products" />
            <h1 id="products-heading" className={p.h1}>
              Products the studio <em>builds and runs.</em>
            </h1>
            <p className={s.lead}>{productsIntro}</p>
            <Link href={action.href} className={cx("bp-btn bp-btn-pulse", p.big)}>
              {action.label}
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <p className={c.heroVisits}>
              {products.map((product) => (
                <a
                  key={product.slug}
                  href={product.site.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={s.textLink}
                >
                  Visit {product.name}
                  <i aria-hidden="true">↗</i>
                </a>
              ))}
            </p>
          </div>

          <nav className={s.pair} aria-label="Jump to a product">
            {products.map((product) => (
              <a key={product.slug} href={`#${product.slug}`} className={s.pairTile}>
                <Mark slug={product.slug} />
                <span>
                  <b>{product.name}</b>
                  <span>{productStatusLabel[product.status]}</span>
                </span>
              </a>
            ))}
          </nav>
        </div>
      </section>

      {products.map((product) => {
        const project = getProject(product.slug);
        return (
          <article
            key={product.slug}
            id={product.slug}
            className={s.product}
            data-tone={product.slug}
            aria-labelledby={`${product.slug}-heading`}
          >
            <div className="bp-shell">
              <div className={s.productGrid}>
                <div className={s.productSay}>
                  <p className={s.status}>{productStatusLabel[product.status]}</p>
                  <h2 id={`${product.slug}-heading`} className={s.productName}>
                    <Mark slug={product.slug} />
                    {product.name}
                  </h2>
                  <p className={s.productLine}>{product.line}</p>
                  <p className={s.productWhy}>{product.purpose}</p>
                  <ul className={c.chips}>
                    {product.chips.map((chip) => (
                      <li key={chip}>{chip}</li>
                    ))}
                  </ul>
                  <ol className={c.flow} aria-label={`How ${product.name} works`}>
                    {project.flow.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <p className={c.actions}>
                    <a
                      href={product.site.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={s.productLink}
                    >
                      Visit {product.name}
                      <i aria-hidden="true">↗</i>
                    </a>
                    <Link href={`/work/${product.slug}`} className={c.ghost}>
                      How we built it
                    </Link>
                  </p>
                </div>
                <ProductStage
                  host={product.site.host}
                  href={product.site.href}
                  views={product.views}
                  mobile={product.mobile}
                  checkedOn={productsCheckedOn}
                />
              </div>

              <FeatureTiles title={product.featuresTitle} features={product.features} />

              <div className={s.facts}>
                <section className={s.fact}>
                  <h3>What it does</h3>
                  <ul>
                    {product.verified.map((line) => (
                      <li key={line}>
                        <span className={s.token}>
                          <Tick />
                        </span>
                        {line}
                      </li>
                    ))}
                  </ul>
                </section>
                <section className={s.fact} data-kind="not">
                  <h3>What it does not do</h3>
                  <ul>
                    {product.notClaimed.map((line) => (
                      <li key={line}>
                        <span className={s.token}>
                          <Cross />
                        </span>
                        {line}
                      </li>
                    ))}
                  </ul>
                </section>
                <section className={s.fact}>
                  <h3>Built with</h3>
                  <div className={s.techs}>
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
                  <p style={{ color: "var(--fg-soft)" }}>{product.role}</p>
                </section>
              </div>
            </div>
          </article>
        );
      })}

      <section className={p.sec} aria-labelledby="lab-heading">
        <div className="bp-shell">
          <div className={s.lab}>
            <div>
              <p className={s.status} style={{ background: "#fff", marginBottom: 16 }}>
                Still ahead
              </p>
              <h2 id="lab-heading">
                What is <em style={{ color: "var(--bp-blue)" }}>not finished.</em>
              </h2>
              <p className={s.labLinks}>
                <Link href="/work" className={s.textLink}>
                  Project library
                  <Go />
                </Link>
                <Link href="/lab" className={s.textLink}>
                  Proof lab
                  <Go />
                </Link>
              </p>
            </div>
            <ul className={c.ahead}>
              {productsAhead.map((item) => (
                <li key={item.line}>
                  <b>{item.product}</b>
                  <em>{item.label}</em>
                  <span>{item.line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Closing
        id="products-close"
        title="What could we build for you?"
        href={action.href}
        label={action.label}
      />
      <StickyBar href={action.href} label="Start" note="Free written review" />
    </Page>
    </>
  );
}
