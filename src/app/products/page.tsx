import "@/app/pulse-products.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { productBySlug, productStatusLabel, products } from "@/content/products";
import { pageFrame } from "@/content/platform";
import { InView } from "@/components/pulse/InView";
import { Claims } from "@/components/pulse/products/Claims";
import {
  ClipdeskArt,
  ClipdeskMark,
  RelayArt,
  RelayMark,
} from "@/components/pulse/products/identity";

export const metadata: Metadata = buildMetadata({
  title: "Products",
  description:
    "Two internal systems: Relay, the acquisition system of record, and Clipdesk, the content side of the studio. What is released, what is in development, and what we will not claim.",
  path: "/products",
});

function Down() {
  return (
    <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 3.5v11M4.5 10 9 14.5 13.5 10" />
    </svg>
  );
}

export default function ProductsPage() {
  const relay = productBySlug("relay") ?? products[0];
  const clipdesk = productBySlug("clipdesk") ?? products[1];

  return (
    <div className="bp-page bpr">
      <header className="bp-shell bpr-open">
        <div className="bpr-open-main">
          <p className="bp-label">Products</p>
          <h1 className="bp-page-title bpr-title">
            Two systems, <em>both ours.</em>
          </h1>
          <p className="bpr-open-lede">
            These are the studio&rsquo;s own systems. Neither of them is for sale.
          </p>
          <p className="bpr-open-note">{pageFrame.products}</p>
        </div>

        <nav className="bpr-index" aria-label="The two systems">
          <a href={`#${relay.slug}`} className="bpr-index-item">
            <RelayMark className="bpr-index-mark" />
            <span>
              <span className="bpr-index-name">{relay.name}</span>
              <span className="bpr-index-status">
                <i className="bpr-dot" aria-hidden="true" />
                {productStatusLabel[relay.status]}
              </span>
            </span>
            <span className="bpr-index-go">
              <Down />
            </span>
          </a>
          <a href={`#${clipdesk.slug}`} className="bpr-index-item">
            <ClipdeskMark className="bpr-index-mark" />
            <span>
              <span className="bpr-index-name">{clipdesk.name}</span>
              <span className="bpr-index-status">
                <i className="bpr-dot bpr-dot-coral" aria-hidden="true" />
                {productStatusLabel[clipdesk.status]}
              </span>
            </span>
            <span className="bpr-index-go">
              <Down />
            </span>
          </a>
        </nav>
      </header>

      {/* ── Relay. Words first, the hand-on running off the sheet beside them. ── */}
      <article id={relay.slug} className="bpr-chapter bpr-relay" aria-labelledby="relay-name">
        <div className="bpr-relay-top">
          <div className="bpr-relay-text">
            <p className="bpr-status">
              <i className="bpr-dot" aria-hidden="true" />
              {productStatusLabel[relay.status]}
            </p>
            <h2 id="relay-name" className="bpr-wordmark">
              <RelayMark tone="blue" />
              {relay.name}
            </h2>
            <p className="bpr-line">{relay.line}</p>
            <p className="bpr-purpose">{relay.purpose}</p>
            <dl className="bpr-role">
              <dt>The role it plays</dt>
              <dd>{relay.role}</dd>
            </dl>
          </div>
          <InView as="figure" className="bpr-relay-art">
            <RelayArt />
          </InView>
        </div>
        <div className="bp-shell bpr-relay-claims">
          <Claims verified={relay.verified} notClaimed={relay.notClaimed} />
        </div>
      </article>

      {/* ── Clipdesk. The cut first, across the full width; the words under it. ── */}
      <div className="bpr-under-ink">
        <article id={clipdesk.slug} className="bpr-chapter bpr-clip" aria-labelledby="clipdesk-name">
          <div className="bp-shell">
            <InView as="figure" className="bpr-clip-art">
              <ClipdeskArt />
              <p className="bpr-status">
                <i className="bpr-dot bpr-dot-coral" aria-hidden="true" />
                {productStatusLabel[clipdesk.status]}
              </p>
            </InView>

            <div className="bpr-clip-body">
              <div className="bpr-clip-name">
                <h2 id="clipdesk-name" className="bpr-wordmark">
                  <ClipdeskMark />
                  {clipdesk.name}
                </h2>
                <p className="bpr-line">{clipdesk.line}</p>
              </div>
              <div className="bpr-clip-text">
                <p className="bpr-purpose">{clipdesk.purpose}</p>
                <dl className="bpr-role">
                  <dt>The role it plays</dt>
                  <dd>{clipdesk.role}</dd>
                </dl>
              </div>
            </div>

            <Claims verified={clipdesk.verified} notClaimed={clipdesk.notClaimed} />
          </div>
        </article>
      </div>

      <div className="bpr-under-coral">
        <div className="bpr-chapter bpr-after">
          <section className="bp-shell bpr-why" aria-labelledby="why">
            <div className="bpr-why-head">
              <p className="bp-label">Why this page exists</p>
              <h2 id="why" className="bp-display">
                Engineering you can check.
              </h2>
            </div>
            <div className="bpr-why-text">
              <p>
                A studio that says it can build should be able to show what it built. These two
                are real. What is not true yet is labelled as not true.
              </p>
              <p>
                Neither of these is for sale. They are how the work gets acquired and how the
                evidence gets published. We show them because they are engineering we have done,
                not because we are selling them.
              </p>
              <p>
                Clipdesk is in development. When it ships, this page will say what shipped and
                what did not. Until then there is nothing here to demo, and we are not going to
                describe a roadmap as a capability.
              </p>
              <div className="bpr-why-links">
                <Link href="/work" className="bp-link">
                  See the work that is finished
                </Link>
                <Link href="/lab" className="bp-link">
                  See the proof lab
                </Link>
              </div>
            </div>
          </section>

          <section className="bp-shell" aria-label="Your project">
            <div className="bpr-end">
              <p className="bp-display bpr-end-line">The same people build yours.</p>
              <div className="bpr-end-act">
                <Link href="/team" className="bp-btn bp-btn-quiet">
                  Meet the engineers
                </Link>
                <Link href="/start" className="bp-btn bp-btn-pulse">
                  Start a project
                  <span className="bp-btn-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
