import Link from "next/link";
import { getCapability, offerForCapability } from "@/content/capabilities";
import { industryForProject } from "@/content/knowledge";
import { productBySlug } from "@/content/products";
import {
  projects,
  projectStatusLabel,
  relatedProjects,
  type ProjectEntry,
} from "@/content/projects";
import { ProjectCover } from "../Poster";
import { STUDY_LINE, peopleForProject } from "../work2/bits";
import {
  Arrow,
  Build,
  PersonCard,
  StickyBar,
  TechChips,
  WORK,
  WorkCard,
  capabilityHref,
  kindLabel,
  workHref,
} from "./bits";
import { FlowStage } from "./FlowStage";
import { Reveal } from "./Reveal";
import { Reviews } from "./Reviews";
import s from "./w3.module.css";

const ACTION = "Build something like this";
const SHOWN = 3;

/** The challenge as one strong statement: the first sentence leads. */
function splitLead(text: string) {
  const cut = text.indexOf(". ");
  return cut < 0 ? [text, ""] : [text.slice(0, cut + 1), text.slice(cut + 2)];
}

function Tick() {
  return (
    <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <circle cx="22" cy="22" r="22" fill="currentColor" opacity="0.12" />
      <path d="M14 22.5l5.5 5.5L30 17" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const Decision = ({ text }: { text: string }) => (
  <li className={s.decision}>
    <Tick />
    <span>{text}</span>
  </li>
);

export function ProjectCase({ project: p }: { project: ProjectEntry }) {
  const isStudy = p.kind === "practice";
  const product = productBySlug(p.id);
  const live = p.status === "live";
  const start = `/start?project=${p.id}`;
  const [lead, rest] = splitLead(p.challenge);
  const industry = industryForProject(p);
  const crewOf = peopleForProject(p);
  // Among relevant specialists, those with a published photograph come first.
  const people = {
    credited: crewOf.credited,
    relevant: [...crewOf.relevant].sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo))),
  };
  const crew = people.credited.length + people.relevant.length;
  const related = relatedProjects(p.id);
  const rung = offerForCapability(p.capabilities[0]);
  const at = projects.findIndex((item) => item.id === p.id);
  const turns = [
    { way: "Previous", item: projects[(at - 1 + projects.length) % projects.length] },
    { way: "Next", item: projects[(at + 1) % projects.length] },
  ];
  const titleSize = p.name.length <= 8 ? "" : p.name.length <= 14 ? s.titleMid : s.titleLong;
  const site = product?.site ?? (p.kind === "studio" && p.urls[0] ? { href: p.urls[0].href, host: p.urls[0].label } : undefined);

  return (
    <article className={`bp-page ${s.page}`}>
      {/* 1. Hero and facts */}
      <header className={`${s.ink} ${s.hero}`}>
        <div className="bp-shell">
          <Link href={WORK} className={s.back}>
            ← All work
          </Link>
          <div className={s.heroGrid}>
            <div className={s.heroText}>
              <p className={`${s.kicker} ${live ? s.kickerLive : isStudy ? "" : s.kickerBuild}`}>
                <i aria-hidden="true" />
                {kindLabel(p)}
              </p>
              <h1 className={`${s.title} ${titleSize}`}>{p.name}</h1>
              <p className={s.heroLede}>{p.scope}</p>
              <div className={s.actions}>
                <Link href={start} className={`bp-btn bp-btn-pulse ${s.btn}`}>
                  {ACTION} <Arrow />
                </Link>
                {site ? (
                  <a href={site.href} className={s.more} rel="noopener">
                    {site.host} ↗
                  </a>
                ) : null}
              </div>
            </div>
            <div className={s.art}>
              <i className={s.artSlab} aria-hidden="true" />
              <i className={s.artDot} aria-hidden="true" />
              <span className={s.cover}>
                <ProjectCover project={p} priority />
              </span>
            </div>
          </div>
          <dl className={s.facts}>
            <div className={`${s.fact} ${live ? s.factLive : s.factHot}`}>
              <dt>Status</dt>
              <dd>{projectStatusLabel[p.status]}</dd>
            </div>
            {industry?.published ? (
              <Link href={industry.href} className={`${s.fact} ${s.factLink}`}>
                <dt>Industry</dt>
                <dd>{industry.short}</dd>
              </Link>
            ) : (
              <div className={s.fact}>
                <dt>Industry</dt>
                <dd>{industry?.short ?? p.industry}</dd>
              </div>
            )}
            <div className={s.fact}>
              <dt>Platforms</dt>
              <dd>{p.platforms.join(" · ")}</dd>
            </div>
            <div className={s.fact}>
              <dt>Stack</dt>
              <dd>
                <TechChips names={p.technologies} />
              </dd>
            </div>
          </dl>
        </div>
      </header>

      {/* 2. The problem and the approach */}
      <section className={s.sec}>
        <div className="bp-shell">
          <div className={s.problem}>
            <h2 className={s.eyebrow}>{isStudy ? "The problem" : "The brief"}</h2>
            <p className={s.statement} data-rv>
              {lead} {rest ? <span>{rest}</span> : null}
            </p>
          </div>
          <FlowStage
            title={p.walkthrough?.title ?? "How it fits together"}
            note={p.walkthrough?.note}
            labels={p.flow}
            texts={p.walkthrough?.steps}
          />
          {isStudy ? (
            <p className={s.note} style={{ marginTop: 20 }}>
              {STUDY_LINE}
            </p>
          ) : null}
        </div>
      </section>

      {/* 3. What it enables */}
      <section className={`${s.sec} ${s.mist}`}>
        <div className="bp-shell">
          <div className={s.enable}>
            <div className={s.enableText}>
              <h2 className={s.eyebrow}>{isStudy ? "What this design enables" : "Where it stands"}</h2>
              <p className={s.outcome} data-rv>
                {p.outcome}
              </p>
              <p className={s.capsLabel}>The capabilities behind it</p>
              <span className={`${s.chips} ${s.chipsLight}`}>
                {p.capabilities.map(getCapability).map((c) => (
                  <Link key={c.id} href={capabilityHref(c.id)} className={s.chip}>
                    {c.need}
                  </Link>
                ))}
              </span>
            </div>
            <ul className={s.decisions} aria-label={isStudy ? "Design decisions" : "Engineering scope"} data-rv>
              {p.work.slice(0, SHOWN).map((item) => (
                <Decision key={item} text={item} />
              ))}
              {p.work.length > SHOWN ? (
                <li>
                  <details className={s.fold}>
                    <summary>
                      Show all {p.work.length} {isStudy ? "design decisions" : "parts of the build"}
                    </summary>
                    <ul>
                      {p.work.slice(SHOWN).map((item) => (
                        <Decision key={item} text={item} />
                      ))}
                    </ul>
                  </details>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. Who */}
      {crew > 0 ? (
        <section className={s.sec}>
          <div className="bp-shell">
            <div className={s.who}>
            <div className={s.whoText}>
              <h2 className={s.h2}>
                  {people.credited.length ? (
                    <>
                      The people <em>on it.</em>
                    </>
                  ) : (
                    <>
                      Specialists for <em>work like this.</em>
                    </>
                  )}
                </h2>
              <p className={s.lede}>Credits come only from the project record. Everyone else is shown because their discipline matches this work.</p>
              <Link href="/team" className={s.more}>
                Meet the whole team →
              </Link>
            </div>
            <div className={s.people} data-n={crew}>
              {people.credited.map((c) => (
                <PersonCard key={c.person.id} person={c.person} line={c.line} credited />
              ))}
              {people.relevant.map((person) => (
                <PersonCard key={person.id} person={person} line={person.role} />
              ))}
            </div>
            </div>
          </div>
        </section>
      ) : null}

      <Reviews projectId={p.id} />

      {/* 5. Build something like this */}
      <section className={s.sec} style={{ paddingTop: 0 }}>
        <div className="bp-shell">
          <Build
            capabilityId={p.capabilities[0]}
            title="Build something like this."
            lede={`Tell us what you are building. Work like ${p.name} starts with ${rung.name}, at a published price that is the same for everyone.`}
            href={start}
            action={ACTION}
          />
        </div>
      </section>

      {/* 6. More work */}
      <section className={`${s.sec} ${s.cloud}`}>
        <div className="bp-shell">
          {related.length > 0 ? (
            <>
              <div className={s.head}>
                <h2 className={s.h2}>Related work</h2>
                <Link href={WORK} className={s.more}>
                  All work →
                </Link>
              </div>
              <div className={s.grid3}>
                {related.map((item) => (
                  <WorkCard key={item.id} project={item} />
                ))}
              </div>
            </>
          ) : null}
          <nav className={s.turns} aria-label="More projects">
            {turns.map(({ way, item }) => (
              <Link
                key={way}
                href={workHref(item.id)}
                className={way === "Next" ? s.turn : `${s.turn} ${s.turnPrev}`}
                rel={way === "Next" ? "next" : "prev"}
              >
                <span className={s.turnArt}>
                  <ProjectCover project={item} />
                </span>
                <span style={{ minWidth: 0 }}>
                  <small>{way} project</small>
                  <strong>{item.name}</strong>
                </span>
                <i aria-hidden="true">{way === "Next" ? "→" : "←"}</i>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <StickyBar label={p.name} sub={kindLabel(p)} href={start} action="Build like this" />
      <Reveal />
    </article>
  );
}
