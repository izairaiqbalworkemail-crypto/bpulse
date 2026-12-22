import type { ReactNode } from "react";
import Link from "next/link";
import type { Lot } from "@/content/types";
import { indexProjects } from "@/content/catalogue";
import { figureDisclaimer } from "@/content/lots";
import { pageFrame } from "@/content/platform";
import { Portrait } from "@/components/pulse/Portrait";
import { Poster } from "@/components/pulse/Poster";
import { Catalog, type CatalogGroup, type CatalogItem } from "./Catalog";
import { ProjectCard, StatusChip, WorkCta } from "./parts";
import { caseCredits, figuresOf, host, lineOf, workOrder } from "./data";
import { facetGroups, facetsOf } from "./facets";

/** The words a search can find a case by. Figures are left out on purpose. */
function searchText(lot: Lot): string {
  const facets = facetsOf(lot.slug);
  return [
    lot.client,
    lot.title,
    lot.summary,
    lot.detail,
    ...(lot.highlights ?? []),
    lineOf(lot, "Stack"),
    lineOf(lot, "Platform"),
    lineOf(lot, "Scope"),
    lineOf(lot, "Constraint"),
    ...Object.values(facets).flat(),
    ...caseCredits(lot).map((credit) => credit.person.name),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function groupsOf(lots: Lot[]): CatalogGroup[] {
  return facetGroups.map((group) => {
    const counts = new Map<string, number>();
    for (const lot of lots) {
      for (const value of facetsOf(lot.slug)[group.id]) {
        counts.set(value, (counts.get(value) ?? 0) + 1);
      }
    }
    const values = [...counts]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
    return { ...group, values };
  });
}

/** The featured project: the cover at full size, and the whole story beside it. */
function Feature({ lot }: { lot: Lot }) {
  // DeepIDV's figures are kept to its own case page (see FOUNDER-CONFIRM.md).
  const figures = lot.slug === "deepidv" ? [] : figuresOf(lot);
  const credits = caseCredits(lot);
  const constraint = lineOf(lot, "Constraint");
  const tag = figureDisclaimer(lot);
  return (
    <article className="bpw-feature">
      <Link
        href={`/work/${lot.slug}`}
        className="bpw-feature-art"
        aria-hidden="true"
        tabIndex={-1}
      >
        <Poster lot={lot} />
      </Link>
      <div className="bpw-feature-body">
        <div className="bp-chips">
          <span className="bp-chip bp-chip-mist">Featured project</span>
          <StatusChip lot={lot} />
          {constraint ? <span className="bp-chip">{constraint}</span> : null}
        </div>
        <h2 className="bpw-feature-title">
          <Link href={`/work/${lot.slug}`}>{lot.client}</Link>
        </h2>
        <p className="bpw-feature-text">{lot.summary}</p>
        <p className="bpw-feature-text">
          <strong>Our part.</strong> {lot.detail ?? lot.outcome}
        </p>

        {figures.length > 0 ? (
          <div className="bpw-feature-figures">
            <div className="bp-figures">
              {figures.map((figure) => (
                <p key={figure.label} className="bp-figure">
                  <span className="bp-figure-value">{figure.value}</span>
                  <span className="bp-figure-label">{figure.label}</span>
                </p>
              ))}
            </div>
            <p className="bp-source">
              Client-reported on {host(lot.attribution.sourceUrl)}. Not audited by us.
            </p>
          </div>
        ) : tag ? (
          <p className="bpw-tag">{tag}</p>
        ) : null}

        <ul className="bpw-feature-team" aria-label="Built by">
          {credits.map(({ person }) => (
            <li key={person.id}>
              <Link href={`/team/${person.id}`} className="bpw-mini">
                <Portrait person={person} sizes="40px" className="bpw-mini-face" />
                <span className="bpw-mini-text">
                  <span className="bpw-mini-name">{person.name}</span>
                  <span className="bpw-mini-role">{person.role}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <Link href={`/work/${lot.slug}`} className="bp-btn bp-btn-ink bpw-feature-go">
          View the project
          <span className="bp-btn-arrow" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    </article>
  );
}

function MoreRow({ project }: { project: (typeof indexProjects)[number] }) {
  const inner = (
    <>
      <span className="bpw-row-client">
        {project.client}
        {project.url ? (
          <span className="bpw-row-go" aria-hidden="true">
            ↗
          </span>
        ) : null}
      </span>
      <span className="bpw-row-line">{project.line}</span>
      <span className="bpw-row-meta">
        <span className="bp-chip">{project.stack}</span>
        <span className="bpw-row-state">
          {[project.entryState, project.year].filter(Boolean).join(" · ")}
        </span>
      </span>
    </>
  );
  return project.url ? (
    <a href={project.url} target="_blank" rel="noopener noreferrer" className="bpw-row">
      {inner}
    </a>
  ) : (
    <div className="bpw-row">{inner}</div>
  );
}

/**
 * The work catalog. One featured project, the other eight as covers, filters
 * that work, and the rest of the portfolio as a compact list underneath.
 */
export function WorkIndexPage() {
  const items: CatalogItem[] = workOrder.map((lot) => ({
    slug: lot.slug,
    facets: facetsOf(lot.slug),
    text: searchText(lot),
  }));
  const cards: Record<string, ReactNode> = {};
  for (const lot of workOrder) cards[lot.slug] = <ProjectCard lot={lot} />;
  const more = indexProjects.map((project) => ({
    id: project.id,
    text: [project.client, project.line, project.stack, project.entryState, project.year]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  }));
  const moreRows: Record<string, ReactNode> = {};
  for (const project of indexProjects) moreRows[project.id] = <MoreRow project={project} />;

  return (
    <div className="bp-page bpw">
      <header className="bpw-top">
        <div className="bp-shell bpw-top-grid">
          <h1 className="bp-page-title bpw-title">
            <span className="bp-page-title-in">
              Products we built, <em>and who built them.</em>
            </span>
          </h1>
          <p className="bp-lede bpw-top-lede">{pageFrame.work}</p>
        </div>
      </header>

      <Catalog
        items={items}
        groups={groupsOf(workOrder)}
        feature={<Feature lot={workOrder[0]} />}
        cards={cards}
        more={more}
        moreRows={moreRows}
        moreHead={
          <div key="more-head" className="bp-head-row bpw-more-head">
            <div className="bp-head">
              <h2 id="bpw-more-title" className="bp-display bpw-more-title">
                More work
              </h2>
              <p className="bp-lede">
                {indexProjects.length} more projects in one line each: client, what it is and
                the stack. A link where the product is public. No figures for these.
              </p>
            </div>
          </div>
        }
      />

      <WorkCta
        title="Your case is not here yet."
        text="It starts with a free written read of what you are building, from a senior engineer."
      />
    </div>
  );
}
