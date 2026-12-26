import Link from "next/link";
import { capabilities } from "@/content/capabilities";
import { industries, industryForProject, stats } from "@/content/knowledge";
import { projects, type ProjectEntry } from "@/content/projects";
import { Trail } from "@/components/Trail";
import { BrandMark } from "@/components/BrandMark";
import { ProjectCover } from "../Poster";
import { Arrow, CoverCard, MobileBar, STUDY_LINE, workHref } from "./bits";
import { ScrollFlag } from "./ScrollFlag";
import s from "./w2.module.css";

const ACTION = "Start a project";
const BASE = "/work";

type Filters = {
  industry?: string;
  capability?: string;
  platform?: string;
  technology?: string;
  q?: string;
};
const keys = ["industry", "capability", "platform", "technology", "q"] as const;

const fold = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const technologies = [...new Set(projects.flatMap((p) => p.technologies))];

/** Everything a visitor might type to find a project. */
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
      .map((i) => ({ value: i.id, label: i.name })),
    test: (p: ProjectEntry, value: string) => industryForProject(p)?.id === value,
  },
  {
    id: "capability" as const,
    label: "Capability",
    options: capabilities
      .filter((c) => c.evidence.length > 0)
      .map((c) => ({ value: c.id, label: c.need })),
    test: (p: ProjectEntry, value: string) => p.capabilities.includes(value),
  },
  {
    id: "platform" as const,
    label: "Platform",
    options: [...new Set(projects.flatMap((p) => p.platforms))]
      .sort()
      .map((value) => ({ value, label: value })),
    test: (p: ProjectEntry, value: string) => p.platforms.includes(value),
  },
];

/**
 * Unknown values in the address are dropped, so a stale link still works.
 * Older links name an industry or a technology as it is written on a project
 * ("Fintech", "React Native"); those are matched without regard to case.
 */
export function readFilters(params: Record<string, string | string[] | undefined>) {
  const one = (key: string) => {
    const raw = params[key];
    return (Array.isArray(raw) ? raw[0] : raw)?.trim();
  };
  const filters: Filters = {};
  for (const group of groups) {
    const value = one(group.id);
    if (!value) continue;
    const key = fold(value);
    const option =
      group.options.find((o) => o.value === value) ??
      group.options.find((o) => fold(o.value) === key || fold(o.label) === key);
    if (option) filters[group.id] = option.value;
  }
  const industry = one("industry");
  if (industry && !filters.industry) {
    const key = fold(industry);
    const named = industries.find((i) => i.projects.length > 0 && fold(i.short) === key);
    const written = projects.find((p) => fold(p.industry) === key);
    const match = named ?? (written ? industryForProject(written) : undefined);
    if (match) filters.industry = match.id;
  }
  const technology = one("technology");
  if (technology) {
    const match = technologies.find((t) => fold(t) === fold(technology));
    if (match) filters.technology = match;
  }
  const q = one("q")?.slice(0, 60);
  if (q && fold(q)) filters.q = q;
  return filters;
}

function hrefFor(filters: Filters) {
  const query = new URLSearchParams();
  for (const key of keys) if (filters[key]) query.set(key, filters[key]!);
  const text = query.toString();
  return text ? `${BASE}?${text}#results` : `${BASE}#results`;
}

const matches = (p: ProjectEntry, filters: Filters) =>
  groups.every((g) => !filters[g.id] || g.test(p, filters[g.id]!)) &&
  (!filters.technology || p.technologies.includes(filters.technology)) &&
  (!filters.q || fold(filters.q).split(" ").every((word) => haystack.get(p.id)!.includes(word)));

function EmptyMark() {
  return (
    <svg viewBox="0 0 96 96" className={s.emptyMark} aria-hidden="true" fill="none">
      <rect x="8" y="14" width="56" height="42" rx="10" stroke="#3545ee" strokeWidth="4" strokeDasharray="6 9" strokeLinecap="round" />
      <rect x="32" y="40" width="56" height="42" rx="10" fill="#e3e8ff" />
      <circle cx="60" cy="61" r="7" fill="#ff6547" />
    </svg>
  );
}

export function WorkCatalog({ filters }: { filters: Filters }) {
  const active = keys.some((key) => filters[key]);
  const found = projects.filter((p) => matches(p, filters));
  const studies = projects.filter((p) => p.kind !== "studio");
  const studio = projects.filter((p) => p.kind === "studio");
  const featured = studies.filter((p) => p.featured);
  const lead = featured.slice(0, 4);
  const rest = [...featured.slice(4), ...studies.filter((p) => !p.featured)];
  const fan = featured.slice(0, 3);
  const stateKey = keys.map((key) => filters[key] ?? "").join("|");

  return (
    <div className={`bp-page ${s.page}`}>
      <header className={`bp-shell ${s.catHero}`}>
        <Trail items={[{ name: "Work" }]} path="/work" />
        <div className={s.heroText}>
          <h1 className={s.catTitle}>
            Engineering you can <em>inspect.</em>
          </h1>
          <p className={s.lede} style={{ maxWidth: "34ch" }}>
            {stats.studies} engineering studies and {stats.studioProjects} studio
            products, each with its problem, approach and stack.
          </p>
          <div className={s.actions}>
            <Link href="/start" className={`bp-btn bp-btn-pulse ${s.btn}`}>
              {ACTION} <Arrow />
            </Link>
          </div>
        </div>
        <div className={s.fan}>
          {fan.map((p, index) => (
            <Link key={p.id} href={workHref(p.id)} aria-label={p.name}>
              <ProjectCover project={p} priority={index === 0} />
            </Link>
          ))}
        </div>
      </header>

      <section className="bp-shell" id="results" style={{ scrollMarginTop: 96 }}>
        <nav className={s.filters} aria-label="Filter the work" key={stateKey}>
          <span className={s.filtersLabel}>Filter</span>
          {groups.map((group) => {
            const current = group.options.find((o) => o.value === filters[group.id]);
            return (
              <details key={group.id} className={current ? `${s.menu} ${s.menuOn}` : s.menu} name="w2-filter">
                <summary>
                  {current ? <BrandMark name={current.label} size={20} /> : null}
                  {current ? current.label : group.label}
                </summary>
                <ul className={s.menuList}>
                  <li>
                    <Link
                      href={hrefFor({ ...filters, [group.id]: undefined })}
                      aria-current={current ? undefined : "true"}
                      scroll={false}
                    >
                      Any {group.label.toLowerCase()}
                    </Link>
                  </li>
                  {group.options.map((option) => (
                    <li key={option.value}>
                      <Link
                        href={hrefFor({ ...filters, [group.id]: option.value })}
                        aria-current={option.value === current?.value ? "true" : undefined}
                        scroll={false}
                      >
                        <span className={s.menuLabel}>
                          <BrandMark name={option.label} size={22} />
                          {option.label}
                        </span>
                        <span className={s.menuCount}>
                          {projects.filter((p) => matches(p, { ...filters, [group.id]: option.value })).length}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
          {filters.technology && (
            <Link
              href={hrefFor({ ...filters, technology: undefined })}
              className={s.chipOn}
              scroll={false}
              aria-label={`Remove the ${filters.technology} filter`}
            >
              <BrandMark name={filters.technology} size={22} />
              {filters.technology} <i aria-hidden="true">×</i>
            </Link>
          )}
          <form action={BASE} method="get" role="search" className={s.search}>
            {keys.map((key) =>
              key !== "q" && filters[key] ? (
                <input key={key} type="hidden" name={key} value={filters[key]} />
              ) : null,
            )}
            <label>
              <span className="bp-sr">Search the work</span>
              <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13.2 13.2 17 17" />
              </svg>
              <input
                type="search"
                name="q"
                defaultValue={filters.q ?? ""}
                placeholder="Search"
                maxLength={60}
                autoComplete="off"
                enterKeyHint="search"
              />
            </label>
          </form>
          {active && (
            <Link href={`${BASE}#results`} className={s.clear} scroll={false}>
              Clear
            </Link>
          )}
        </nav>

        {active ? (
          found.length === 0 ? (
            <div className={s.empty}>
              <EmptyMark />
              <h2 className={s.h2}>Nothing published for that yet.</h2>
              <p className={s.sub} style={{ marginTop: 0 }}>
                No project on record matches {filters.q ? "that search" : "all of these filters"}.
              </p>
              <Link href={`${BASE}#results`} className={s.quietLink} scroll={false}>
                Clear filters →
              </Link>
            </div>
          ) : (
            <>
              <p className={s.count} aria-live="polite">
                {found.length} of {projects.length} projects
              </p>
              <div className={s.mosaic}>
                {found.slice(0, 4).map((p) => (
                  <CoverCard key={p.id} project={p} />
                ))}
              </div>
              {found.length > 4 && (
                <details className={s.showAll}>
                  <summary>Show {found.length - 4} more</summary>
                  <div className={s.grid3}>
                    {found.slice(4).map((p) => (
                      <CoverCard key={p.id} project={p} />
                    ))}
                  </div>
                </details>
              )}
            </>
          )
        ) : (
          <>
            <div className={s.mosaic}>
              {lead.map((p) => (
                <CoverCard key={p.id} project={p} className={s.rise} />
              ))}
            </div>
            <details className={s.showAll}>
              <summary>Show {rest.length} more studies</summary>
              <div className={s.grid3}>
                {rest.map((p) => (
                  <CoverCard key={p.id} project={p} />
                ))}
              </div>
            </details>
          </>
        )}
        <p className={s.note} style={{ marginTop: 32, maxWidth: "62ch" }}>
          {STUDY_LINE}
        </p>
      </section>

      {!active && (
        <section className={`${s.ink} ${s.band}`} style={{ marginTop: "var(--w2-gap)" }}>
          <div className="bp-shell">
            <div className={s.studioHead}>
              <h2 className={s.h2}>Built by the studio.</h2>
              <p className={s.sub}>
                Products we own and run ourselves, with their real status.
              </p>
            </div>
            <div className={s.trio}>
              {studio.map((p) => (
                <CoverCard key={p.id} project={p} className={s.rise} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className={`bp-shell ${s.band}`}>
        <div className={s.end}>
          <h2 className={s.endTitle}>What are you building?</h2>
          <Link href="/start" className={`bp-btn bp-btn-pulse ${s.btn}`}>
            {ACTION} <Arrow />
          </Link>
        </div>
      </section>

      <MobileBar label="Work" href="/start" action={ACTION} />
      <ScrollFlag />
    </div>
  );
}
