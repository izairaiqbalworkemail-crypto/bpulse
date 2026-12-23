import "@/app/pulse-products.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { getProject } from "@/content/projects";
import { productStatusLabel, products } from "@/content/products";
import { ClipdeskMark, RelayMark } from "@/components/pulse/products/identity";
import { Claims } from "@/components/pulse/products/Claims";
import { Workflow } from "@/components/pulse/products/Workflow";

export const metadata: Metadata = buildMetadata({
  title: "Products",
  description:
    "Explore Relay and Clipdesk through interactive examples of how the studio handles enquiries and produces original work.",
  path: "/products",
});

export default function ProductsPage() {
  return (
    <div className="bp-page bprod">
      <header className="bp-shell bprod-intro">
        <div>
          <p className="bp-label">Studio products</p>
          <h1 className="bp-page-title">
            Tools we <em>use ourselves.</em>
          </h1>
          <p>
            Two internal products, from the first client conversation to the
            final take. Try a sample workflow in each.
          </p>
        </div>
        <nav aria-label="Jump to a product">
          {products.map((p) => (
            <a href={"#" + p.slug} key={p.slug}>
              {p.slug === "relay" ? <RelayMark /> : <ClipdeskMark />}
              {p.name} ↓
            </a>
          ))}
        </nav>
      </header>
      <div className="bp-shell">
        {products.map((p) => {
          const project = getProject(p.slug);
          return (
            <article
              key={p.slug}
              className={"bprod-product bprod-" + p.slug}
              id={p.slug}
            >
              <div className="bprod-head">
                <div>
                  <h2>
                    {p.slug === "relay" ? (
                      <RelayMark tone="blue" />
                    ) : (
                      <ClipdeskMark />
                    )}
                    {p.name}
                  </h2>
                  <p>{p.line}</p>
                </div>
                <div className="bprod-info">
                  <p>{productStatusLabel[p.status]}</p>
                  <Link href={"/work/" + p.slug}>Explore {p.name} ↗</Link>
                </div>
              </div>
              <Workflow slug={p.slug} flow={project.flow} />
              <details>
                <summary>
                  How {p.name} works <span aria-hidden>+</span>
                </summary>
                <p>{p.purpose}</p>
                <Claims verified={p.verified} notClaimed={p.notClaimed} />
                <p>{p.role}</p>
              </details>
            </article>
          );
        })}
        <section className="bprod-research">
          <div>
            <p className="bp-label">In development</p>
            <h2>Research &amp; publishing.</h2>
          </div>
          <div>
            <p>
              We’re exploring how to research topics, test audience interest and
              prepare scripts before recording in Clipdesk.
            </p>
            <p>
              The <Link href="/work/breakthrough-pulse">studio website ↗</Link>{" "}
              already brings projects, portfolios and enquiries together.
            </p>
            <div>
              <Link className="bp-link" href="/work">
                Project library
              </Link>{" "}
              <Link className="bp-link" href="/lab">
                Proof lab
              </Link>
            </div>
          </div>
        </section>
        <section className="bprod-end">
          <h2>What could we build for your team?</h2>
          <Link href="/team" className="bp-link">
            Meet the team
          </Link>
          <Link href="/start" className="bp-btn bp-btn-pulse">
            Start a project →
          </Link>
        </section>
      </div>
    </div>
  );
}
