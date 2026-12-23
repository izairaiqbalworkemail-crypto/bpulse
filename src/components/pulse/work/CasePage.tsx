import Link from "next/link";
import { directory, portfolioFor } from "../people/portfolio";
import { getCapability, offerForCapability } from "@/content/capabilities";
import {
  projects,
  projectStatusLabel,
  relatedProjects,
  type ProjectEntry,
} from "@/content/projects";
import { getSpecialist } from "@/content/specialists";
import { Portrait } from "../Portrait";
import { InView } from "../InView";
import { Walkthrough } from "./Walkthrough";
import { ProjectCover } from "../Poster";
import { StudyLink, WorkCta } from "./parts";
import { studyType } from "./data";

function Neighbour({
  lot,
  way,
}: {
  lot: ProjectEntry;
  way: "Previous" | "Next";
}) {
  return (
    <Link
      href={`/work/${lot.id}`}
      className={`bpw-nb bpw-nb-${way.toLowerCase()}`}
    >
      <span className="bpw-nb-art">
        <ProjectCover project={lot} />
      </span>
      <span className="bpw-nb-text">
        <span className="bpw-nb-way">
          {way === "Previous" ? <span aria-hidden="true">← </span> : null}
          {way} project
          {way === "Next" ? <span aria-hidden="true"> →</span> : null}
        </span>
        <span className="bpw-nb-name">{lot.name}</span>
        <span className="bpw-nb-kind">{lot.industry}</span>
      </span>
    </Link>
  );
}

export function CasePage({ project: p }: { project: ProjectEntry }) {
  const position = projects.findIndex((item) => item.id === p.id);
  const query = `?project=${p.id}`;
  const offer = offerForCapability(p.capabilities[0]);
  const compact = !p.featured && p.work.length < 3;
  const hasPortfolio = directory.some((person) =>
    portfolioFor(person).some((entry) => entry.project.id === p.id)
  );
  const isStudy = p.kind === "practice";
  return (
    <article
      className={`bp-page study ${compact ? "study-short" : ""}`}
      data-art={p.art}
    >
      <div className="bp-shell">
        <nav className="study-nav">
          <Link href="/work">← All work</Link>
          <Link href={`/work?industry=${encodeURIComponent(p.industry)}`}>
            {p.industry}
          </Link>
        </nav>
        <header className="study-top">
          <div>
            <p className="bp-label">
              {studyType[p.kind]}
              {!isStudy && ` · ${projectStatusLabel[p.status]}`}
            </p>
            <h1 className="bp-page-title">{p.name}</h1>
            <p className="bp-lede">{p.scope}</p>
            <div className="bp-chips">
              {p.platforms.map((t) => (
                <Link
                  key={t}
                  href={`/work?platform=${encodeURIComponent(t)}`}
                  className="bp-chip"
                >
                  {t}
                </Link>
              ))}
            </div>
            {p.urls.map((u) => (
              <a className="bp-link" key={u.href} href={u.href}>
                {u.label}
              </a>
            ))}
          </div>
          <div className="study-art">
            <ProjectCover project={p} />
          </div>
        </header>
        <div className="study-columns">
          <div>
            <section>
              <h2 className="bpd-heading">
                {compact ? "The brief" : "The engineering challenge"}
              </h2>
              <p className="study-question">{p.challenge}</p>
            </section>
            {p.walkthrough ? (
              <Walkthrough flow={p.flow} example={p.walkthrough} />
            ) : (
              <InView as="figure" className="study-flow">
                <figcaption>
                  {p.art === "architecture"
                    ? "Planning sequence"
                    : p.id === "indoor-navigation"
                      ? "Position estimate"
                      : "Workflow"}
                </figcaption>
                <ol>
                  {p.flow.map((label, i) => (
                    <li key={label} style={{ animationDelay: `${i * 150}ms` }}>
                      {label}
                    </li>
                  ))}
                </ol>
              </InView>
            )}
            <section>
              <h2 className="bpd-heading">
                {isStudy ? "Design decisions" : "Engineering scope"}
              </h2>
              <ul className="study-decisions">
                {p.work.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
            <section className="study-result">
              <h2 className="bp-label">
                {isStudy ? "What this design enables" : "Outcome"}
              </h2>
              <p>{p.outcome}</p>
            </section>
            {p.contributions.map((c) => {
              const person = getSpecialist(c.personId);
              return (
                <Link
                  key={person.id}
                  className="bpd-person"
                  href={`/team/${person.id}`}
                >
                  <Portrait person={person} sizes="64px" />
                  <span>
                    <strong>{person.name}</strong>
                    {c.line}
                  </span>
                  ↗
                </Link>
              );
            })}
          </div>
          <aside>
            <div className="study-aside">
              <h2>Capabilities</h2>
              {p.capabilities.map(getCapability).map((c) => (
                <Link key={c.id} href={c.href}>
                  {c.need} <span aria-hidden="true">↗</span>
                </Link>
              ))}
              <details open={!compact}>
                <summary>Technology</summary>
                <div className="bp-chips">
                  {p.technologies.map((t) => (
                    <Link
                      key={t}
                      href={`/work?technology=${encodeURIComponent(t)}`}
                      className="bp-chip"
                    >
                      {t}
                    </Link>
                  ))}
                </div>
              </details>
              <h2>For a similar project</h2>
              {hasPortfolio && (
                <Link href={"/team" + query}>Find related expertise ↗</Link>
              )}
              <Link href={offer.href + query}>
                {offer.name} · {offer.price} ↗
              </Link>
              <Link href={`/start${query}`} className="bp-btn bp-btn-pulse">
                Discuss your brief →
              </Link>
            </div>
          </aside>
        </div>
        <section className="study-related">
          <h2 className="bpd-heading">Related work</h2>
          {relatedProjects(p.id).map((project) => (
            <StudyLink key={project.id} project={project} />
          ))}
        </section>
      </div>
      <nav className="bpw-neighbours" aria-label="More projects">
        <div className="bp-shell bpw-neighbours-grid">
          <Neighbour
            lot={projects[(position + projects.length - 1) % projects.length]}
            way="Previous"
          />
          <Neighbour
            lot={projects[(position + 1) % projects.length]}
            way="Next"
          />
        </div>
      </nav>
      <WorkCta query={query} />
    </article>
  );
}
