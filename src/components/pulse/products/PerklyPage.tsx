import Link from "next/link";
import { ProductLink } from "@/components/analytics/ProductLink";
import { Trail } from "@/components/Trail";
import { perklyPage } from "@/content/perkly";
import {
  productBySlug,
  productCta,
  productView,
  productsCheckedOn,
  releaseLabel,
} from "@/content/products";
import { ProductMark } from "./identity";
import s from "./perkly.module.css";

export function PerklyPage() {
  const product = productBySlug("perkly");
  if (!product) return null;
  const cta = productCta(product);
  const heroShot = productView(product, "extension");
  const privacyShot = productView(product, "how");

  return (
    <div className={s.page}>
      <section className={s.hero} aria-labelledby="perkly-heading">
        <div className={s.wrap}>
          <Trail
            items={[{ name: "Products", href: "/products" }, { name: "Perkly" }]}
            path="/products/perkly"
          />
          <p className={s.kicker}>
            <ProductMark slug="perkly" />
            Perkly · {releaseLabel[product.release]}
          </p>
          <h1 id="perkly-heading">{perklyPage.headline}</h1>
          <p className={s.lede}>{perklyPage.lede}</p>
          <p className={s.status}>{perklyPage.statusNote}</p>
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
            <Link href="/work/perkly" className={s.ghost}>
              How we are building it
            </Link>
          </div>
        </div>
        <figure className={s.heroShot}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroShot.src} alt={heroShot.alt} width={1440} height={900} />
          <figcaption>
            Capture of {product.site.host}/extension on {productsCheckedOn}. Perkly labels this
            screen as an illustration and states that the current pill runs on its own workspace.
          </figcaption>
        </figure>
      </section>

      <section className={s.band} aria-labelledby="perkly-surfaces">
        <div className={s.wrap}>
          <header className={s.head}>
            <h2 id="perkly-surfaces">Four surfaces. Only what is built is called built.</h2>
            <p>Improve, Learn, Discover and Rewards are the companion. Planned work stays labelled.</p>
          </header>
          <ol className={s.surfaces}>
            {perklyPage.surfaces.map((surface, index) => (
              <li key={surface.name}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{surface.name}</h3>
                <em>{surface.state}</em>
                <p>{surface.line}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={s.bandAlt} aria-labelledby="perkly-growth">
        <div className={s.wrap}>
          <header className={s.head}>
            <h2 id="perkly-growth">Every profession has a next level.</h2>
            <p>
              Prepared examples from the Perkly companion. No paid model request was made for this
              page. The improver currently runs as rules in the browser.
            </p>
          </header>
          <ul className={s.professions}>
            {perklyPage.professions.map((item) => (
              <li key={item.name}>
                <h3>{item.name}</h3>
                <p className={s.next}>{item.next}</p>
                <p className={s.draft}>
                  <span>Draft</span>
                  {item.draft}
                </p>
                <p className={s.improved}>
                  <span>Improved</span>
                  {item.improved}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={s.band} aria-labelledby="perkly-money">
        <div className={s.wrap}>
          <header className={s.head}>
            <h2 id="perkly-money">A proposed split. Not a wage.</h2>
            <p>
              If a direct-sold sponsor funds an eligible view, the configured illustration is 50%
              member, 40% company and 10% operating reserve. That is a proposed allocation, not a
              guaranteed income and not an available withdrawal.
            </p>
          </header>
          <ul className={s.split}>
            {perklyPage.allocation.map((row) => (
              <li key={row.who}>
                <b>{row.share}</b>
                <strong>{row.who}</strong>
                <span>{row.note}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={s.bandAlt} aria-labelledby="perkly-privacy">
        <div className={s.wrap}>
          <header className={s.head}>
            <h2 id="perkly-privacy">The companion does not read the other site.</h2>
          </header>
          <ul className={s.privacy}>
            {perklyPage.privacy.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <figure className={s.inlineShot}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={privacyShot.src} alt={privacyShot.alt} width={1440} height={900} />
            <figcaption>Perkly how-it-works page, captured {productsCheckedOn}.</figcaption>
          </figure>
        </div>
      </section>

      <section className={s.band} aria-labelledby="perkly-eng">
        <div className={s.wrap}>
          <header className={s.head}>
            <h2 id="perkly-eng">What this work asks of the company.</h2>
            <p>
              These are engineering directions evidenced by the Perkly repository. Payments, payouts
              and the Chrome Web Store listing are still ahead.
            </p>
          </header>
          <ul className={s.eng}>
            {perklyPage.engineering.map((item) => (
              <li key={item.name}>
                <h3>{item.name}</h3>
                <p>{item.line}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={s.close} aria-labelledby="perkly-close">
        <div className={s.wrap}>
          <h2 id="perkly-close">Built in Pakistan by Breakthrough Pulse.</h2>
          <p>
            Breakthrough Pulse is the parent company. Perkly keeps its own name, site and product
            interface.{" "}
            <a href="https://www.bpulse.dev">Built by Breakthrough Pulse.</a>
          </p>
          <div className={s.actions}>
            {cta.external ? (
              <ProductLink href={cta.href} className={s.primary}>
                {cta.label}
                <i aria-hidden="true">↗</i>
              </ProductLink>
            ) : (
              <Link href="/products/perkly" className={s.primary}>
                Read about Perkly
              </Link>
            )}
            <Link href="/products" className={s.ghost}>
              All products
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
