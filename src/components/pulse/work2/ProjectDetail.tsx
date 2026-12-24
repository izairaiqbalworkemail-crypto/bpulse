import Link from "next/link";
import { getCapability } from "@/content/capabilities";
import { industryForProject, technologyHref } from "@/content/knowledge";
import { projects, relatedProjects, type ProjectEntry } from "@/content/projects";
import { ProjectCover } from "../Poster";
import { FlowDiagram } from "./FlowDiagram";
import {
  Arrow,
  CoverCard,
  Crew,
  Engage,
  MobileBar,
  STUDY_LINE,
  capabilityHref,
  kindLabel,
  peopleForProject,
  workHref,
} from "./bits";
import { ScrollFlag } from "./ScrollFlag";
import s from "./w2.module.css";

const ACTION = "Start a similar project";

/** The challenge as one strong statement: the first sentence leads. */
function splitLead(text: string) {
  const cut = text.indexOf(". ");
  return cut < 0 ? [text, ""] : [text.slice(0, cut + 1), text.slice(cut + 2)];
}

function Knot() {
  return (
    <svg viewBox="0 0 320 320" className={s.knot} aria-hidden="true" fill="none" strokeLinecap="round">
      <g>
        <circle cx="160" cy="160" r="150" stroke="#32364a" strokeWidth="2" strokeDasharray="4 14" />
        <circle cx="160" cy="10" r="7" fill="#e3e8ff" />
      </g>
      <g>
        <path d="M160 52a108 108 0 0 1 108 108" stroke="#3545ee" strokeWidth="14" />
        <path d="M160 268A108 108 0 0 1 52 160" stroke="#e3e8ff" strokeWidth="14" />
      </g>
      <g>
        <path d="M160 94a66 66 0 1 1-66 66" stroke="#f8f9fc" strokeWidth="3" strokeDasharray="2 12" />
        <circle cx="94" cy="160" r="9" fill="#d9f7e8" />
      </g>
      <circle cx="160" cy="160" r="22" fill="#ff6547" />
    </svg>
  );
}

function Seal() {
  return (
    <svg viewBox="0 0 200 200" className={s.seal} aria-hidden="true" fill="none">
      <g>
        <circle cx="100" cy="100" r="92" stroke="#2632c9" strokeWidth="2" strokeDasharray="3 11" strokeLinecap="round" />
        <circle cx="100" cy="8" r="8" fill="#ff6547" />
      </g>
      <circle cx="100" cy="100" r="66" fill="#3545ee" />
      <path d="M72 102l19 19 38-42" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ProjectDetail({ project: p }: { project: ProjectEntry }) {
  const isStudy = p.kind === "practice";
  const compact = !p.featured && p.work.length < 3;
  const start = `/start?project=${p.id}`;
  const [lead, rest] = splitLead(p.challenge);
  const industry = industryForProject(p);
  const people = peopleForProject(p);
  const related = relatedProjects(p.id);
  const external = p.urls[0];
  const at = projects.findIndex((item) => item.id === p.id);
  const turns = [
    { way: "Previous", cls: s.turnPrev, item: projects[(at - 1 + projects.length) % projects.length] },
    { way: "Next", cls: s.turnNext, item: projects[(at + 1) % projects.length] },
  ];

  return (
    <article className={`bp-page ${s.page} ${compact ? s.tight : ""}`}>
      <div className="bp-shell">
        <Link href="/work" className={s.back}>
          ← All work
        </Link>
        <header className={s.hero}>
          <div className={s.heroText}>
            <p className={isStudy ? s.kicker : `${s.kicker} ${s.kickerStudio}`}>
              {kindLabel(p)}
            </p>
            <h1 className={p.name.length > 14 ? `${s.title} ${s.titleLong}` : s.title}>
              {p.name}
            </h1>
            <p className={s.lede}>{p.scope}</p>
            <div className={s.actions}>
              <Link href={start} className={`bp-btn bp-btn-pulse ${s.btn}`}>
                {ACTION} <Arrow />
              </Link>
              {external && (
                <a href={external.href} className={s.quietLink} rel="noopener">
                  {external.label} ↗
                </a>
              )}
            </div>
          </div>
          <div className={s.heroArt}>
            <i className={s.heroPlate} aria-hidden="true" />
            <i className={s.heroPlateDots} aria-hidden="true" />
            <div className={s.heroCover}>
              <ProjectCover project={p} priority />
            </div>
            {p.featured &&
              p.platforms.slice(0, 3).map((platform) => (
                <span key={platform} className={s.heroChip}>
                  {platform}
                </span>
              ))}
          </div>
        </header>
      </div>

      <section className={`${s.ink} ${s.band}`}>
        <div className={`bp-shell ${s.problem}`}>
          <div className={s.rise}>
            <h2 className={s.eyebrow}>{isStudy ? "The problem" : "The brief"}</h2>
            <p className={s.statement}>
              {lead} {rest && <span>{rest}</span>}
            </p>
          </div>
          <Knot />
        </div>
      </section>

      <section className={`bp-shell ${s.band}`}>
        <div className={s.approachHead}>
          <h2 className={s.h2}>{p.walkthrough?.title ?? "How it fits together"}</h2>
          {isStudy && <p className={`${s.note} ${s.sub}`}>{STUDY_LINE}</p>}
        </div>
        <div className={`${s.stage} ${s.grow}`}>
          <FlowDiagram labels={p.flow} texts={p.walkthrough?.steps} />
          {p.walkthrough && <p className={s.flowNote}>{p.walkthrough.note}</p>}
        </div>
        <details className={s.more}>
          <summary>{isStudy ? "Design decisions" : "Engineering scope"}</summary>
          <ul className={s.decisions}>
            {p.work.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>
      </section>

      <section className={`${s.mist} ${s.band}`}>
        <div className="bp-shell">
          <div className={s.outcome}>
            <Seal />
            <div className={s.rise}>
              <h2 className={s.eyebrow}>
                {isStudy ? "What this design enables" : "Where it stands"}
              </h2>
              <p className={s.outcomeText}>{p.outcome}</p>
            </div>
          </div>
          <p className={s.line}>
            {industry &&
              (industry.published ? (
                <Link href={industry.href}>{industry.name}</Link>
              ) : (
                <span>{industry.name}</span>
              ))}
            {p.capabilities.map(getCapability).map((c) => (
              <Link key={c.id} href={capabilityHref(c.id)}>
                {c.need}
              </Link>
            ))}
            {p.platforms.map((t) => (
              <span key={t}>{t}</span>
            ))}
            {p.technologies
              .filter((t) => !p.capabilities.some((id) => getCapability(id).need === t))
              .map((t) => {
              const href = technologyHref(t);
              return href ? (
                <Link key={t} href={href}>
                  {t}
                </Link>
              ) : (
                <span key={t}>{t}</span>
              );
            })}
          </p>
        </div>
      </section>

      <section className={`bp-shell ${s.band}`}>
        <div className={`${s.build} ${s.grow}`}>
          <div>
            <h2 className={s.buildTitle}>Building something like this?</h2>
            <Engage capabilityId={p.capabilities[0]} />
            <div className={s.actions}>
              <Link href={start} className={`bp-btn ${s.btn} ${s.btnLight}`}>
                {ACTION} <Arrow />
              </Link>
            </div>
          </div>
          <Crew credited={people.credited} relevant={people.relevant} />
        </div>
      </section>

      {related.length > 0 && (
        <section className={`bp-shell ${s.band}`} style={{ paddingTop: 0 }}>
          <div className={s.relatedHead}>
            <h2 className={s.h2}>Related work</h2>
            <Link href="/work" className={s.quietLink}>
              All work →
            </Link>
          </div>
          <div className={s.trio}>
            {related.map((item) => (
              <CoverCard key={item.id} project={item} className={s.rise} />
            ))}
          </div>
        </section>
      )}

      <nav className={`bp-shell ${s.turns}`} aria-label="More projects">
        {turns.map(({ way, cls, item }) => (
          <Link key={way} href={workHref(item.id)} className={`${s.turn} ${cls}`} rel={way === "Next" ? "next" : "prev"}>
            <span className={s.turnArt}>
              <ProjectCover project={item} />
            </span>
            <span className={s.turnText}>
              <span className={s.turnWay}>{way} project</span>
              <span className={s.turnName}>{item.name}</span>
            </span>
            <i className={s.turnArrow} aria-hidden="true">
              {way === "Next" ? "→" : "←"}
            </i>
          </Link>
        ))}
      </nav>

      <MobileBar label={p.name} href={start} action={ACTION} />
      <ScrollFlag />
    </article>
  );
}
