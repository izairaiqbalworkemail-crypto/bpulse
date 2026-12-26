import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { offerForCapability } from "@/content/capabilities";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { getProject, projects, relatedProjects, type ProjectEntry } from "@/content/projects";
import { getSpecialist } from "@/content/specialists";
import { BrandMark } from "@/components/BrandMark";
import { ProductLink } from "@/components/analytics/ProductLink";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import { Reviews } from "../work3/Reviews";
import { bookHref, idOf, mapFor, statusOf, workHref } from "./data";
import { ProjectMap } from "./ProjectMap";
import { Story } from "./Story";
import { Tilt } from "./Tilt";
import s from "./w4.module.css";

/** The scheduling link is external once the owner sets it; the form is a route. */
function Book({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  return href.startsWith("/") ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className} rel="noopener">
      {children}
    </a>
  );
}

const Arrow = () => (
  <span className="bp-btn-arrow" aria-hidden="true">
    →
  </span>
);

/** Big names stay big: the size follows the longest word, not the breakpoint alone. */
function sizeOf(name: string) {
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  if (name.length <= 9) return "s";
  return longest <= 10 && name.length <= 18 ? "m" : "l";
}

/** Roughly how wide the longest word sets, in ems, so the name always fits its column. */
function widthOf(name: string) {
  const em = (word: string) =>
    [...word].reduce(
      (sum, ch) => sum + (/[mwMW]/.test(ch) ? 0.86 : /[A-Z0-9]/.test(ch) ? 0.68 : /[iljI.,·'-]/.test(ch) ? 0.28 : 0.56) - 0.05,
      0.1,
    );
  return Math.max(...name.split(/\s+/).map(em)).toFixed(2);
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function ProjectPage({ project: p }: { project: ProjectEntry }) {
  const book = bookHref(p.id);
  const site = p.urls[0];
  const nodes = mapFor(p);
  const people = nodes.filter((node) => node.group === "people");
  const media: Record<string, ReactNode> = {};
  for (const node of nodes) {
    if (node.group === "people")
      media[node.key] = <Portrait person={getSpecialist(idOf(node.key))} sizes="96px" />;
    if (node.group === "related") media[node.key] = <ProjectCover project={getProject(idOf(node.key))} />;
  }
  const summary = [
    count(people.length, "person", "people"),
    count(p.technologies.length, "technology", "technologies"),
    count(nodes.filter((node) => node.group === "related").length, "related project", "related projects"),
  ];

  const rung = offerForCapability(p.capabilities[0]);
  const offer = activeOffer();
  const price = offerPrice(rung.id);

  const related = relatedProjects(p.id);
  const index = projects.findIndex((item) => item.id === p.id);
  const turns = [
    { way: "Previous", item: projects[(index - 1 + projects.length) % projects.length] },
    { way: "Next", item: projects[(index + 1) % projects.length] },
  ];

  return (
    <article className={`bp-page ${s.page}`}>
      {/* 1. The project */}
      <header className={s.hero}>
        <div className={`${s.shell} ${s.heroGrid}`}>
          <div className={s.heroText}>
            <p className={s.status} data-kind={p.status === "live" ? "live" : p.kind}>
              <i aria-hidden="true" />
              {statusOf(p)}
            </p>
            <h1 className={s.name} data-size={sizeOf(p.name)} style={{ "--w": widthOf(p.name) } as CSSProperties}>
              {p.name}
            </h1>
            <p className={s.scope}>{p.scope}</p>
            <div className={s.actions}>
              <Book href={book} className={`bp-btn bp-btn-pulse ${s.cta}`}>
                <span className={s.long}>Book a call about a project like this</span>
                <span className={s.short}>Book a call</span>
                <Arrow />
              </Book>
              {site ? (
                <ProductLink href={site.href} className={s.site} target="" rel="noopener">
                  {site.label} <span aria-hidden="true">↗</span>
                </ProductLink>
              ) : null}
            </div>
          </div>

          <Tilt className={s.field}>
            <i className={s.fieldRing} aria-hidden="true" />
            <i className={s.fieldSun} aria-hidden="true" />
            <i className={s.fieldLeaf} aria-hidden="true" />
            <div className={s.float}>
              <div className={s.heroCover}>
                <ProjectCover project={p} priority />
              </div>
            </div>
            <ul className={s.platforms} aria-label="Platforms">
              {p.platforms.slice(0, 3).map((platform) => (
                <li key={platform}>
                  <BrandMark name={platform} size={20} />
                  {platform}
                </li>
              ))}
            </ul>
          </Tilt>
        </div>
      </header>

      {/* 2. The project map */}
      <section className={s.mapSec} aria-label="The project map">
        <div className={s.shell}>
          <ProjectMap
            project={{ name: p.name, status: statusOf(p), summary: `${summary[0]}, ${summary[1]} and ${summary[2]} connect to it.` }}
            nodes={nodes}
            media={media}
            centre={<ProjectCover project={p} />}
          />
        </div>
      </section>

      {/* 3. The thinking */}
      <section className={s.storySec} aria-label="The thinking">
        <div className={s.shell}>
          <Story project={p} />
        </div>
      </section>

      <Reviews projectId={p.id} />

      {/* 4. Start something like this */}
      <section className={s.start} id="start">
        <i className={s.startRing} aria-hidden="true" />
        <div className={`${s.shell} ${s.startGrid}`}>
          <div>
            <h2 className={s.startTitle}>Start something like this.</h2>
            <p className={s.startLede}>
              Work like {p.name} starts with {rung.name}, at a published price that is the same for everyone.
            </p>
            <div className={s.startActions}>
              <Book href={book} className={`bp-btn ${s.startBtn}`}>
                Book a call <Arrow />
              </Book>
              <span className={`bp-faces ${s.faces}`} aria-hidden="true">
                {people.slice(0, 3).map((node) => (
                  <Portrait key={node.key} person={getSpecialist(idOf(node.key))} sizes="44px" />
                ))}
              </span>
            </div>
          </div>

          <Link href={rung.href} className={s.ticket}>
            <span className={s.ticketKicker}>Start with</span>
            <strong className={s.ticketName}>{rung.name}</strong>
            <span className={s.ticketMeter}>{rung.meter}</span>
            <span className={s.ticketCut} aria-hidden="true" />
            <span className={s.price}>
              {price ? (
                <>
                  <b>{price.offer}</b>
                  <s>
                    <span className="bp-sr">Published price </span>
                    {price.original}
                  </s>
                </>
              ) : (
                <b>{rung.price}</b>
              )}
            </span>
            {offer && price ? (
              <span className={s.offer}>
                Launch offer · {offer.percent}% off until {offerEndLabel()}
              </span>
            ) : null}
            <span className={s.ticketMore}>
              What it includes <span aria-hidden="true">→</span>
            </span>
          </Link>
        </div>
      </section>

      {/* 5. More work */}
      <section className={s.more}>
        <div className={s.shell}>
          {related.length > 0 ? (
            <>
              <div className={s.moreHead}>
                <h2 className={s.h2}>Related work</h2>
                <Link href="/work" className={s.all}>
                  All work <span aria-hidden="true">→</span>
                </Link>
              </div>
              <ul className={s.related}>
                {related.map((item) => (
                  <li key={item.id}>
                    <Link href={workHref(item.id)} className={s.rel}>
                      <span className={s.relArt}>
                        <ProjectCover project={item} />
                      </span>
                      <span className={s.relText}>
                        <span className={s.relKind}>{statusOf(item)}</span>
                        <strong>{item.name}</strong>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <nav className={s.turns} aria-label="More projects">
            {turns.map(({ way, item }) => (
              <Link
                key={way}
                href={workHref(item.id)}
                className={s.turn}
                data-way={way.toLowerCase()}
                rel={way === "Next" ? "next" : "prev"}
              >
                <span className={s.turnArt}>
                  <ProjectCover project={item} />
                </span>
                <span className={s.turnText}>
                  <small>
                    {way === "Previous" ? <span aria-hidden="true">← </span> : null}
                    {way} project
                    {way === "Next" ? <span aria-hidden="true"> →</span> : null}
                  </small>
                  <strong>{item.name}</strong>
                </span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {/* Slim persistent action on a phone. */}
      <div className={s.bar}>
        <span>{p.name}</span>
        <Book href={book} className="bp-btn bp-btn-pulse">
          Book a call
        </Book>
      </div>
    </article>
  );
}
