import Link from "next/link";
import { type Capability } from "@/content/capabilities";
import { industryForProject, technologyHref } from "@/content/knowledge";
import { getProject } from "@/content/projects";
import { findSpecialist } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { BrandMark } from "@/components/BrandMark";
import { ProjectCover } from "../Poster";
import {
  Arrow,
  CoverCard,
  Crew,
  Engage,
  MobileBar,
  STUDY_LINE,
} from "../work2/bits";
import { ScrollFlag } from "../work2/ScrollFlag";
import s from "../work2/w2.module.css";
import c from "./c2.module.css";

const ACTION = "Start a project";

function Converge({ cap }: { cap: Capability }) {
  return (
    <div className={`${c.conv} ${s.grow}`}>
      <ul className={c.convIn} aria-label="What the work covers">
        {cap.practice.map((item) => (
          <li key={item}>
            <span className={c.pill}>{item}</span>
            <span className={c.wire} aria-hidden="true">
              <i />
            </span>
          </li>
        ))}
      </ul>
      <div className={c.hubWrap} aria-hidden="true">
        <span className={c.link} />
        <span className={c.hub}>
          <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 8c9 0 9 10 17 10M5 28c9 0 9-10 17-10M5 18h25M24 12l6 6-6 6" />
          </svg>
        </span>
        <span className={c.link}>
          <i />
        </span>
      </div>
      <div className={c.out}>
        <p className={c.outLabel}>What you receive</p>
        <p className={c.outText}>{cap.handover}</p>
      </div>
    </div>
  );
}

export function CapabilityDetail({ cap }: { cap: Capability }) {
  const start = `/start?capability=${cap.id}`;
  const focus = getProject(cap.focus);
  const work = cap.evidence.slice(0, 3).map((e) => getProject(e.slug));
  const people = cap.people
    .map((id) => findSpecialist(id))
    .filter((p): p is Specialist => Boolean(p))
    .slice(0, 3);
  const sectors = [
    ...new Map(
      cap.evidence
        .map((e) => industryForProject(getProject(e.slug)))
        .filter((i) => i !== undefined)
        .map((i) => [i.id, i]),
    ).values(),
  ];
  const tech = cap.technologies.filter((t) => technologyHref(t)).slice(0, 8);

  return (
    <article className={`bp-page ${s.page}`}>
      <div className="bp-shell">
        <Link href="/missions" className={s.back}>
          ← All capabilities
        </Link>
        <header className={s.hero}>
          <div className={s.heroText}>
            <p className={s.kicker}>Capability</p>
            <h1 className={cap.need.length > 12 ? `${s.title} ${s.titleLong}` : s.title}>
              {cap.need}
            </h1>
            <p className={s.lede} style={{ maxWidth: "34ch" }}>
              {cap.involves}
            </p>
            <div className={s.actions}>
              <Link href={start} className={`bp-btn bp-btn-pulse ${s.btn}`}>
                {ACTION} <Arrow />
              </Link>
            </div>
          </div>
          <div className={s.heroArt}>
            <i className={s.heroPlate} aria-hidden="true" />
            <i className={s.heroPlateDots} aria-hidden="true" />
            <div className={s.heroCover}>
              <ProjectCover project={focus} />
            </div>
            {cap.practice.map((item) => (
              <span key={item} className={s.heroChip}>
                {item}
              </span>
            ))}
          </div>
        </header>
      </div>

      <section className={`${s.ink} ${s.band}`}>
        <div className={`bp-shell ${s.problem}`} style={{ position: "relative" }}>
          <div className={s.rise}>
            <h2 className={s.eyebrow}>The question to settle first</h2>
            <p className={`${s.statement} ${c.question}`}>{cap.question}</p>
          </div>
          <span className={c.qmark} aria-hidden="true">
            ?
          </span>
        </div>
      </section>

      <section className={`${s.mist} ${s.band}`}>
        <div className="bp-shell">
          <h2 className={s.h2}>How we approach it</h2>
          <Converge cap={cap} />
        </div>
      </section>

      <section className={`bp-shell ${s.band}`}>
        <div className={s.relatedHead}>
          <div>
            <h2 className={s.h2}>Related work</h2>
            <p className={s.sub}>{STUDY_LINE}</p>
          </div>
          <Link href={`/work?capability=${cap.id}#results`} className={s.quietLink}>
            All {cap.evidence.length} in the catalog →
          </Link>
        </div>
        <div className={s.trio}>
          {work.map((p) => (
            <CoverCard key={p.id} project={p} className={s.rise} />
          ))}
        </div>
        <p className={`${s.line} ${s.lineCloud}`}>
          {sectors.map((i) =>
            i.published ? (
              <Link key={i.id} href={i.href}>
                {i.name}
              </Link>
            ) : (
              <span key={i.id}>{i.name}</span>
            ),
          )}
          {tech.map((t) => (
            <Link key={t} href={technologyHref(t)!}>
              <BrandMark name={t} size={20} />
              {t}
            </Link>
          ))}
        </p>
      </section>

      <section className={`bp-shell ${s.band}`} style={{ paddingTop: 0 }}>
        <div className={`${s.build} ${s.grow}`}>
          <div>
            <h2 className={s.buildTitle}>Need this on your product?</h2>
            <Engage capabilityId={cap.id} />
            <div className={s.actions}>
              <Link href={start} className={`bp-btn ${s.btn} ${s.btnLight}`}>
                {ACTION} <Arrow />
              </Link>
            </div>
          </div>
          <Crew relevant={people} />
        </div>
      </section>

      <MobileBar label={cap.need} href={start} action={ACTION} />
      <ScrollFlag />
    </article>
  );
}
