import Link from "next/link";
import { capabilities } from "@/content/capabilities";
import { industries, industryForProject, stats } from "@/content/knowledge";
import { ladder } from "@/content/ladder";
import { productStatusLabel, products } from "@/content/products";
import { getProject, projects, projectStatusLabel, type ProjectEntry } from "@/content/projects";
import { ProjectCover } from "../Poster";
import { STUDY_LINE } from "../work2/bits";
import type { readFilters } from "../work2/WorkCatalog";
import { Arrow, StickyBar, WORK, WorkCard, workHref } from "./bits";
import { Reveal } from "./Reveal";
import s from "./w3.module.css";

const ACTION = "Start a project";
type Filters = ReturnType<typeof readFilters>;
const keys = ["industry", "capability", "platform", "technology", "q"] as const;

const fold = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const haystack = new Map(
  projects.map((p) => [
    p.id,
    fold([p.name, p.scope, p.industry, ...p.platforms, ...p.technologies].join(" ")),
  ]),
);

const groups = [
  {
    id: "industry" as const,
    label: "Industry",
    options: industries
      .filter((i) => i.projects.length > 0)
      .map((i) => ({ value: i.id, label: i.name, count: i.projects.length })),
    test: (p: ProjectEntry, value: string) => industryForProject(p)?.id === value,
  },
  {
    id: "capability" as const,
    label: "Capability",
    options: capabilities
      .filter((c) => c.evidence.length > 0)
      .map((c) => ({ value: c.id, label: c.need, count: c.evidence.length })),
    test: (p: ProjectEntry, value: string) => p.capabilities.includes(value),
  },
  {
    id: "platform" as const,
    label: "Platform",
    options: [...new Set(projects.flatMap((p) => p.platforms))].sort().map((value) => ({
      value,
      label: value,
      count: projects.filter((p) => p.platforms.includes(value)).length,
    })),
    test: (p: ProjectEntry, value: string) => p.platforms.includes(value),
  },
];

function hrefFor(filters: Filters) {
  const query = new URLSearchParams();
  for (const key of keys) if (filters[key]) query.set(key, filters[key]!);
  const text = query.toString();
  return text ? `${WORK}?${text}#results` : `${WORK}#results`;
}

const matches = (p: ProjectEntry, filters: Filters) =>
  groups.every((g) => !filters[g.id] || g.test(p, filters[g.id]!)) &&
  (!filters.technology || p.technologies.includes(filters.technology)) &&
  (!filters.q || fold(filters.q).split(" ").every((word) => haystack.get(p.id)!.includes(word)));

export function Catalogue({ filters }: { filters: Filters }) {
  const active = keys.some((key) => filters[key]);
  const found = projects.filter((p) => matches(p, filters));
  const studies = projects.filter((p) => p.kind !== "studio");
  const featured = studies.filter((p) => p.featured);
  const lead = featured.slice(0, 4);
  const rest = [...featured.slice(4), ...studies.filter((p) => !p.featured)];
  const otherStudio = projects.filter(
    (p) => p.kind === "studio" && !products.some((item) => item.slug === p.id),
  );
  const heroCovers = projects.filter((p) => p.featured && p.kind === "practice").slice(0, 2);
  const read = ladder[0];
  const stateKey = keys.map((key) => filters[key] ?? "").join("|");

  return (
    <div className={`bp-page ${s.page}`}>
      {/* 1. Hero, then the products the studio built and runs */}
      <header className={`${s.ink} ${s.hero} ${s.catHero}`}>
        <div className="bp-shell">
          <div className={s.catGrid}>
            <div className={s.heroText}>
              <p className={`${s.kicker} ${s.kickerLive}`}>
                <i aria-hidden="true" />
                {stats.studioProjects} studio products · {stats.studies} engineering studies
              </p>
              <h1 className={s.catTitle}>
                Work you can open and <em>inspect.</em>
              </h1>
              <p className={s.heroLede}>
                Products we built and run ourselves, then the engineering behind the hard parts, written down.
              </p>
              <div className={s.actions}>
                <Link href="/start" className={`bp-btn bp-btn-pulse ${s.btn}`}>
                  {ACTION} <Arrow />
                </Link>
              </div>
            </div>
            <div className={s.catArt}>
              <span style={{ display: "block", borderRadius: 24, overflow: "hidden", aspectRatio: "16 / 10" }}>
                <ProjectCover project={heroCovers[0]} priority />
              </span>
              <span className={s.catArtB} style={{ display: "block", borderRadius: 16, overflow: "hidden", aspectRatio: "16 / 10" }}>
                <ProjectCover project={heroCovers[1]} />
              </span>
            </div>
          </div>

          <div className={s.head}>
            <div>
              <h2 className={s.h2}>
                Built and run <em>by the studio.</em>
              </h2>
            </div>
            <Link href="/products" className={s.more}>
              About our products →
            </Link>
          </div>
          <div className={s.products}>
            {products.map((item) => (
              <article key={item.slug} className={s.product} data-rv>
                <Link href={workHref(item.slug)} aria-label={`${item.name}: read the case`}>
                  <span style={{ display: "block", borderRadius: 16, overflow: "hidden", aspectRatio: "16 / 10" }}>
                    <ProjectCover project={getProject(item.slug)} />
                  </span>
                </Link>
                <div className={s.productTop}>
                  <h3 className={s.productName}>{item.name}</h3>
                  <span className={item.status === "live" ? `${s.status} ${s.statusLive}` : s.status}>
                    <i aria-hidden="true" />
                    {productStatusLabel[item.status]}
                  </span>
                </div>
                <p className={s.productLine}>{item.line}</p>
                <div className={s.productActs}>
                  <Link href={workHref(item.slug)} className={`bp-btn ${s.btn} ${s.btnWhite}`}>
                    Read the case <Arrow />
                  </Link>
                  <a href={item.site.href} className={s.more} rel="noopener">
                    {item.site.host} ↗
                  </a>
                </div>
              </article>
            ))}
            {otherStudio.map((p) => (
              <Link key={p.id} href={workHref(p.id)} className={s.third} data-rv>
                <span className={s.turnArt}>
                  <ProjectCover project={p} />
                </span>
                <span>
                  <strong>{p.name}</strong>
                  <span>
                    {projectStatusLabel[p.status]} · {p.scope}
                  </span>
                </span>
                <i aria-hidden="true">→</i>
              </Link>
            ))}
          </div>
        </div>
      </header>

      {/* 2. Studies, with one filter row */}
      <section className={s.sec}>
        <div className="bp-shell">
          <div className={s.head}>
            <div>
              <h2 className={s.h2}>
                {active ? (
                  <>
                    Matching <em>work.</em>
                  </>
                ) : (
                  <>
                    Engineering <em>studies.</em>
                  </>
                )}
              </h2>
              <p className={s.note}>{STUDY_LINE}</p>
            </div>
          </div>

          <div id="results" className={s.filters} key={stateKey}>
            {groups.map((group) => {
              const current = group.options.find((o) => o.value === filters[group.id]);
              return (
                <details key={group.id} className={current ? `${s.menu} ${s.menuOn}` : s.menu}>
                  <summary>{current ? current.label : group.label}</summary>
                  <div className={s.menuList}>
                    <Link href={hrefFor({ ...filters, [group.id]: undefined })} aria-current={!current} scroll={false}>
                      Any {group.label.toLowerCase()}
                    </Link>
                    {group.options.map((o) => (
                      <Link
                        key={o.value}
                        href={hrefFor({ ...filters, [group.id]: o.value })}
                        aria-current={o.value === current?.value}
                        scroll={false}
                      >
                        {o.label}
                        <small>{o.count}</small>
                      </Link>
                    ))}
                  </div>
                </details>
              );
            })}
            {active ? (
              <Link href={`${WORK}#results`} className={s.clear} scroll={false}>
                Clear
              </Link>
            ) : null}
            <form action={WORK} method="get" className={s.search} role="search">
              {(["industry", "capability", "platform", "technology"] as const).map((key) =>
                filters[key] ? <input key={key} type="hidden" name={key} value={filters[key]} /> : null,
              )}
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="9" cy="9" r="6" />
                <path d="M14 14l4 4" />
              </svg>
              <input type="search" name="q" defaultValue={filters.q ?? ""} placeholder="Search work" aria-label="Search work" maxLength={60} />
              <button type="submit">Search</button>
            </form>
          </div>

          {active ? (
            found.length > 0 ? (
              <>
                <p className={s.count}>
                  {found.length} {found.length === 1 ? "project" : "projects"}
                  {filters.technology ? <span> using {filters.technology}</span> : null}
                  {filters.q ? <span> matching “{filters.q}”</span> : null}
                </p>
                <div className={s.grid3}>
                  {found.map((p) => (
                    <WorkCard key={p.id} project={p} />
                  ))}
                </div>
              </>
            ) : (
              <div className={s.empty}>
                <strong>Nothing on record matches that yet.</strong>
                <p className={s.lede}>That does not mean we cannot build it. Tell us what you need and we will say plainly whether it fits.</p>
                <div className={s.actions}>
                  <Link href="/start" className={`bp-btn bp-btn-pulse ${s.btn}`}>
                    {ACTION} <Arrow />
                  </Link>
                  <Link href={`${WORK}#results`} className={s.more} scroll={false}>
                    Clear the filters
                  </Link>
                </div>
              </div>
            )
          ) : (
            <>
              <div className={s.grid2}>
                {lead.map((p) => (
                  <WorkCard key={p.id} project={p} big />
                ))}
              </div>
              <details className={`${s.fold} ${s.showAll}`}>
                <summary>Show all {studies.length} studies</summary>
                <div className={s.grid3}>
                  {rest.map((p) => (
                    <WorkCard key={p.id} project={p} />
                  ))}
                </div>
              </details>
            </>
          )}
        </div>
      </section>

      {/* 3. The ask */}
      <section className={s.sec} style={{ paddingTop: 0 }}>
        <div className="bp-shell">
          <div className={s.ask} data-rv>
            <div>
              <h2>What are you building?</h2>
              <p>
                {read.name} is {read.price.toLowerCase()}: a written reply within {read.meter.toLowerCase()}.
              </p>
            </div>
            <Link href="/start" className={`bp-btn ${s.btn} ${s.btnWhite}`}>
              {ACTION} <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <StickyBar label="bpulse work" sub={`${stats.projects} projects on record`} href="/start" action={ACTION} />
      <Reveal />
    </div>
  );
}
