import type { Metadata } from "next";
import Link from "next/link";
import { ClipdeskMark, RelayMark } from "@/components/pulse/products/identity";
import { Closing, cx } from "@/components/pulse/pricing2/parts";
import p from "@/components/pulse/pricing2/p2.module.css";
import { Cross, Tick } from "@/components/pulse/engage2/art";
import { FlowDemo, StickyBar } from "@/components/pulse/engage2/client";
import { Go, Page } from "@/components/pulse/engage2/parts";
import s from "@/components/pulse/engage2/e2.module.css";
import { technologyHref } from "@/content/knowledge";
import { productStatusLabel, products } from "@/content/products";
import { getProject } from "@/content/projects";
import { metadataFor, seoCopy } from "@/content/seo-copy";

export const metadata: Metadata = metadataFor("/products");

const copy = seoCopy["/products"];
const action = { href: "/read", label: "Get a free project review" };

function Mark({ slug }: Readonly<{ slug: string }>) {
  return slug === "relay" ? <RelayMark /> : <ClipdeskMark />;
}

export default function ProductsPage() {
  return (
    <Page>
      <section className={s.howHero} aria-labelledby="products-heading">
        <div className={cx("bp-shell", s.howGrid)}>
          <div className={s.howSay}>
            <h1 id="products-heading" className={p.h1}>
              Tools the studio <em>builds for itself.</em>
            </h1>
            <p className={s.lead}>{copy.intro}</p>
            <Link href={action.href} className={cx("bp-btn bp-btn-pulse", p.big)}>
              {action.label}
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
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
                  <Link href={`/work/${product.slug}`} className={s.productLink}>
                    Read the {product.name} study
                    <Go />
                  </Link>
                </div>
                <FlowDemo
                  kind={product.slug === "relay" ? "relay" : "clipdesk"}
                  steps={project.flow}
                  label={`How it works, in ${project.flow.length} steps`}
                />
              </div>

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
                  <h3>What we do not claim</h3>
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
                In development
              </p>
              <h2 id="lab-heading">
                Research <em style={{ color: "var(--bp-blue)" }}>and publishing.</em>
              </h2>
            </div>
            <div>
              <p>
                We are exploring how to research topics, test audience interest and prepare scripts
                before recording in Clipdesk.
              </p>
              <p className={s.labLinks}>
                <Link href="/work/breakthrough-pulse" className={s.textLink}>
                  The studio website study
                  <Go />
                </Link>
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
  );
}
