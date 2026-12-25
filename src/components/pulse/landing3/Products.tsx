import Image from "next/image";
import Link from "next/link";
import { getProject, projects, projectStatusLabel } from "@/content/projects";
import { products, productsIntro, productStatusLabel } from "@/content/products";
import { MoreLink, Reveal } from "../landing2/bits";
import { projectArtwork } from "../projectArtwork";
import { Ask } from "./Ask";
import { Browser } from "./Browser";
import v from "./v3.module.css";
import s from "./Products.module.css";

/** The three studies with commissioned covers. Each is labelled as a study. */
const studies = ["deepidv", "sully", "olx-mall"].map(getProject);

const Out = () => (
  <svg viewBox="0 0 16 16" aria-hidden>
    <path d="M4 12 12 4M5.5 4H12v6.5" />
  </svg>
);

/** Lead proof: the two products the studio built and runs, then the studies. */
export function Products() {
  return (
    <section id="products" className={v.sec} aria-labelledby="v3-products-title">
      <div className={v.shell}>
        <Reveal as="header" className={`${v.head} ${v.split}`}>
          <h2 id="v3-products-title" className={v.h2}>
            AI and web products we built <em>and run.</em>
          </h2>
          <div>
            <p className={v.lede}>{productsIntro}</p>
            <MoreLink href="/products">Both products in detail</MoreLink>
          </div>
        </Reveal>

        <div className={s.pair}>
          {products.map((product, index) => {
            const dark = product.slug === "relay";
            return (
              <Reveal key={product.slug} delay={index * 110} className={dark ? `${s.card} ${s.ink}` : s.card}>
                <div className={s.text}>
                  <p className={s.status} data-status={product.status}>
                    <i aria-hidden />
                    {productStatusLabel[product.status]}
                  </p>
                  <h3>{product.name}</h3>
                  <p className={s.line}>{product.line}</p>
                  <ul className={s.chips}>
                    {product.chips.map((chip) => (
                      <li key={chip}>{chip}</li>
                    ))}
                  </ul>
                  <div className={s.links}>
                    <a href={product.site.href} target="_blank" rel="noopener noreferrer" className={s.visit}>
                      Open {product.site.host}
                      <Out />
                    </a>
                    <Link href="/products" className={s.more}>
                      How we built it
                    </Link>
                  </div>
                </div>
                <div className={s.shots}>
                  <Browser
                    className={s.main}
                    dark={dark}
                    host={product.site.host}
                    src={product.views[1].src}
                    alt={product.views[1].alt}
                    sizes="(max-width: 900px) 92vw, 600px"
                  />
                  <Browser
                    className={s.inset}
                    dark={dark}
                    host={product.views[2].label}
                    src={product.views[2].src}
                    alt={product.views[2].alt}
                    sizes="(max-width: 900px) 50vw, 300px"
                  />
                </div>
              </Reveal>
            );
          })}
        </div>

        <div className={s.studies}>
          <Reveal as="header" className={s.studiesHead}>
            <h3>Engineering studies</h3>
            <p>
              A study shows how a pattern gets built. It is not a claim that we delivered for that
              company.
            </p>
          </Reveal>
          <ul className={s.row}>
            {studies.map((project, index) => {
              const { src } = projectArtwork(project);
              return (
                <Reveal as="li" key={project.id} delay={index * 80}>
                  <Link href={"/work/" + project.lotSlug} className={s.study}>
                    <span className={s.art}>
                      {src && <Image src={src} alt="" fill sizes="(max-width: 760px) 70vw, 320px" />}
                    </span>
                    <span className={s.tag}>
                      {projectStatusLabel[project.status]} · {project.industry}
                    </span>
                    <strong>{project.name}</strong>
                    <span className={s.scope}>{project.scope}</span>
                  </Link>
                </Reveal>
              );
            })}
            <Reveal as="li" delay={240}>
              <Link href="/work" className={s.all}>
                <span>
                  All {projects.length}
                  <br />
                  projects
                </span>
                <Out />
              </Link>
            </Reveal>
          </ul>
        </div>

        <Ask title="Have a product like these to build?" />
      </div>
    </section>
  );
}
