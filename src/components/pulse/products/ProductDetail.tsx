import { ProjectCover } from "../Poster";
import { Tilt } from "../work4/Tilt";
import { BrandMark } from "@/components/BrandMark";
import work from "../work4/w4.module.css";
import Link from "next/link";
import { ProductLink } from "@/components/analytics/ProductLink";
import { technologyHref } from "@/content/knowledge";
import { productCta, productPath, products, productsAhead, type Product } from "@/content/products";
import { getProject } from "@/content/projects";
import { SymbolIcon as Icon, type SymbolName } from "./SymbolIcon";
import { ReleaseBadge } from "./ReleaseBadge";
import { Example } from "./Example";
import { Screens } from "./Screens";
import { PerklyPage } from "./PerklyPage";
import s from "./detail.module.css";

const featureIcons: Record<string, SymbolName> = {
  Today: "clock",
  Inbox: "mail",
  Leads: "people",
  "Prospect Check": "target",
  "Jobs & Proposals": "layers",
  Outreach: "edit",
  Studio: "spark",
  Team: "people",
  Projects: "layers",
  "Weekly plan": "calendar",
  Commitments: "check",
  Blockers: "shield",
  Research: "search",
  Discover: "target",
  Understand: "layers",
  Invent: "spark",
  Write: "edit",
  Produce: "play",
  Learn: "book",
  Improve: "spark",
  Rewards: "chart",
};

export function ProductDetail({ product }: { product: Product }) {
  const { slug, name, spotlight, release, features } = product;
  const project = getProject(slug);
  const cta = productCta(product);
  const index = products.findIndex((p) => p.slug === slug);
  const neighbors = [
    { label: "Previous", product: products[(index + products.length - 1) % products.length] },
    { label: "Next", product: products[(index + 1) % products.length] },
  ];
  const ahead = productsAhead.filter((item) => item.product === name);

  return (
    <article className={`bp-page ${s.page}`}>
      <header className={`${work.page} ${work.hero}`}>
        <div className={`${work.shell} ${work.heroGrid}`}>
          <div className={work.heroText}>
            <Link href="/products" className={s.back}>
              <Icon name="left" /> All products
            </Link>
            <ReleaseBadge release={release} className={s.status} showKind />
            <h1 className={`${work.name} ${s.title}`} data-long={name.length > 6}>
              {name}
            </h1>
            <p className={work.scope}>{spotlight.summary}</p>
            <div className={`${work.actions} ${s.heroActions}`}>
              {cta.external && (
                <ProductLink href={cta.href} className={`bp-btn bp-btn-pulse ${work.cta} ${s.visit}`}>
                  {cta.label}{" "}
                  <span className="bp-btn-arrow" aria-hidden="true">
                    ↗
                  </span>
                </ProductLink>
              )}
              <Link href={`/work/${slug}`} className={`${work.site} ${s.study}`}>
                How we built it <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
          <Tilt className={work.field}>
            <i className={work.fieldRing} aria-hidden="true" />
            <i className={work.fieldSun} aria-hidden="true" />
            <i className={work.fieldLeaf} aria-hidden="true" />
            <Example slug={slug} name={name} />
            <ul className={work.platforms} aria-label="Platforms">
              {project.platforms.map((platform) => (
                <li key={platform}>
                  <BrandMark name={platform} size={20} />
                  {platform}
                </li>
              ))}
            </ul>
          </Tilt>
        </div>
      </header>
      <div className={work.shell}>
        <dl className={s.specs}>
          <div>
            <dt>
              <Icon name="screen" />
              Platform
            </dt>
            <dd>{product.operatingSystem}</dd>
          </div>
          <div>
            <dt>
              <Icon name="tag" />
              Access
            </dt>
            <dd>{spotlight.access}</dd>
          </div>
          <div>
            <dt>
              <Icon name="people" />
              Designed for
            </dt>
            <dd>{product.audience}</dd>
          </div>
        </dl>

        <section className={s.section}>
          <h2>
            How {name} <em>works.</em>
          </h2>
          <p className={s.lede}>{product.purpose}</p>
          <ol className={s.steps}>
            {spotlight.stepLabels.map((step, i) => (
              <li key={step}>
                <span>0{i + 1}</span>
                <h3>{step}</h3>
                <p>{project.walkthrough?.steps[i] ?? product.verified[i]}</p>
              </li>
            ))}
          </ol>
          {project.walkthrough?.note && <p className={s.note}>{project.walkthrough.note}</p>}
        </section>

        <section className={s.section}>
          <h2>
            {name} <em>in pictures.</em>
          </h2>
          <Screens
            name={name}
            views={product.views}
            mobile={product.mobile}
            checkedOn={product.lastVerified}
          />
        </section>

        <section className={s.section}>
          <h2>{product.featuresTitle}</h2>
          <ul className={s.features}>
            {features.map((feature) => (
              <li key={feature.name}>
                <span>
                  <Icon name={featureIcons[feature.name] ?? "grid"} />
                </span>
                <div>
                  <h3>{feature.name}</h3>
                  <p>{feature.line}</p>
                  {feature.tag && <small>{feature.tag}</small>}
                </div>
              </li>
            ))}
          </ul>
        </section>
        {slug === "perkly" && <PerklyPage />}

        <section className={s.release}>
          <div>
            <h2>Available now</h2>
            <p>{product.availability}</p>
            <ul>
              {product.notClaimed.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2>What’s next</h2>
            <ul className={s.timeline}>
              {ahead.map((item) => (
                <li key={item.line}>
                  <strong>{item.label}</strong>
                  <p>{item.line}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className={s.build}>
          <div>
            <h2>
              Behind <em>the build.</em>
            </h2>
            <p>{product.role}</p>
            <div className={s.tech}>
              {project.technologies.map((name) => {
                const href = technologyHref(name);
                return href ? (
                  <Link key={name} href={href}>
                    <BrandMark name={name} size={20} />
                    {name}
                  </Link>
                ) : (
                  <span key={name}>
                    <BrandMark name={name} size={20} />
                    {name}
                  </span>
                );
              })}
            </div>
            <div className={s.actions}>
              <Link href={`/work/${slug}`}>
                Read the case study <Icon name="right" />
              </Link>
              {product.codeRepository && (
                <a href={product.codeRepository}>
                  Source code <Icon name="out" />
                </a>
              )}
            </div>
          </div>
          <ul>
            {product.verified.map((line) => (
              <li key={line}>
                <Icon name="check" />
                {line}
              </li>
            ))}
          </ul>
        </section>
        <nav className={work.turns} aria-label="More products">
          {neighbors.map(({ label, product: item }) => (
            <Link
              key={label}
              className={work.turn}
              data-way={label.toLowerCase()}
              rel={label === "Next" ? "next" : "prev"}
              href={productPath(item.slug)}
            >
              <span className={`${work.turnArt} ${s.moreArt}`}>
                <ProjectCover project={getProject(item.slug)} />
              </span>
              <span className={work.turnText}>
                <small>
                  {label === "Previous" && "← "}
                  {label} product{label === "Next" && " →"}
                </small>
                <strong>{item.name}</strong>
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </article>
  );
}
