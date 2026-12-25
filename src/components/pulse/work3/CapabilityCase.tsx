import Link from "next/link";
import { capabilities, offerForCapability, type Capability } from "@/content/capabilities";
import { industryForProject } from "@/content/knowledge";
import { getProject } from "@/content/projects";
import { findSpecialist } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { ProjectCover } from "../Poster";
import { STUDY_LINE } from "../work2/bits";
import {
  Arrow,
  Build,
  PersonCard,
  StickyBar,
  TechChips,
  WORK,
  WorkCard,
  capabilityHref,
  workHref,
} from "./bits";
import { Reveal } from "./Reveal";
import { Reviews } from "./Reviews";
import s from "./w3.module.css";

const ACTION = "Start a project";

/** The approach as one coded diagram: what the work covers, and what you receive. */
function Approach({ cap }: { cap: Capability }) {
  return (
    <div className={s.dia} data-rv>
      <ul className={s.diaIn} aria-label="What the work covers">
        {cap.practice.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <span className={s.wires} aria-hidden="true">
        {cap.practice.map((item) => (
          <span key={item} className={s.wire}>
            <i />
          </span>
        ))}
      </span>
      <span className={`${s.wire} ${s.wireIn}`} aria-hidden="true">
        <i />
      </span>
      <span className={s.hub} aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 8c9 0 9 10 17 10M5 28c9 0 9-10 17-10M5 18h25M24 12l6 6-6 6" />
        </svg>
      </span>
      <span className={`${s.wire} ${s.wireOut}`} aria-hidden="true">
        <i />
      </span>
      <div className={s.diaOut}>
        <small>What you receive</small>
        <p>{cap.handover}</p>
      </div>
    </div>
  );
}

export function CapabilityCase({ cap }: { cap: Capability }) {
  const start = `/start?capability=${cap.id}`;
  const focus = getProject(cap.focus);
  const rung = offerForCapability(cap.id);
  const work = cap.evidence.slice(0, 3).map((e) => getProject(e.slug));
  const people = cap.people
    .map((id) => findSpecialist(id))
    .filter((p): p is Specialist => Boolean(p))
    .slice(0, 4)
    .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
  const sectors = [
    ...new Map(
      cap.evidence
        .map((e) => industryForProject(getProject(e.slug)))
        .filter((i) => i !== undefined)
        .map((i) => [i.id, i]),
    ).values(),
  ];
  const tech = cap.technologies.slice(0, 10);
  const titleSize = cap.need.length <= 8 ? "" : cap.need.length <= 14 ? s.titleMid : s.titleLong;

  return (
    <article className={`bp-page ${s.page}`}>
      {/* 1. Hero and facts */}
      <header className={`${s.ink} ${s.hero}`}>
        <div className="bp-shell">
          <Link href="/missions" className={s.back}>
            ← All capabilities
          </Link>
          <div className={s.heroGrid}>
            <div className={s.heroText}>
              <p className={s.kicker}>
                <i aria-hidden="true" />
                Capability
              </p>
              <h1 className={`${s.title} ${titleSize}`}>{cap.need}</h1>
              <p className={s.heroLede}>{cap.involves}</p>
              <div className={s.actions}>
                <Link href={start} className={`bp-btn bp-btn-pulse ${s.btn}`}>
                  {ACTION} <Arrow />
                </Link>
              </div>
            </div>
            <Link href={workHref(focus.id)} className={s.art} aria-label={`${focus.name}: read the case`}>
              <i className={s.artSlab} aria-hidden="true" />
              <i className={s.artDot} aria-hidden="true" />
              <span className={s.cover}>
                <ProjectCover project={focus} priority />
              </span>
            </Link>
          </div>
          <dl className={s.facts}>
            <Link href={rung.href} className={`${s.fact} ${s.factHot}`}>
              <dt>Starts with</dt>
              <dd>{rung.name}</dd>
            </Link>
            <div className={s.fact}>
              <dt>Takes</dt>
              <dd>{rung.meter}</dd>
            </div>
            <Link href={`${WORK}?capability=${cap.id}#results`} className={`${s.fact} ${s.factLink}`}>
              <dt>On record</dt>
              <dd>
                {cap.evidence.length} {cap.evidence.length === 1 ? "project" : "projects"}
              </dd>
            </Link>
            <div className={s.fact}>
              <dt>The work covers</dt>
              <dd>
                <span className={s.chips}>
                  {cap.practice.map((item) => (
                    <span key={item} className={s.chip}>
                      {item}
                    </span>
                  ))}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </header>

      {/* 2. The buyer's problem and the approach */}
      <section className={`${s.sec} ${s.mist}`}>
        <div className="bp-shell">
          <div className={s.qHead}>
            <h2 className={s.eyebrow}>The question to settle first</h2>
            <p className={s.question} data-rv>
              {cap.question}
            </p>
          </div>
          <Approach cap={cap} />
        </div>
      </section>

      {/* 3. Proof */}
      <section className={s.sec}>
        <div className="bp-shell">
          <div className={s.head}>
            <div>
              <h2 className={s.h2}>
                Where we have <em>worked it out.</em>
              </h2>
              <p className={s.note}>{STUDY_LINE}</p>
            </div>
            <Link href={`${WORK}?capability=${cap.id}#results`} className={s.more}>
              All {cap.evidence.length} in the catalogue →
            </Link>
          </div>
          <div className={s.grid3}>
            {work.map((p) => (
              <WorkCard key={p.id} project={p} />
            ))}
          </div>
          <div className={s.split}>
            <div>
              <h3>Technologies</h3>
              <TechChips names={tech} light />
            </div>
            <div>
              <h3>Industries</h3>
              <span className={`${s.chips} ${s.chipsLight}`}>
                {sectors.map((i) =>
                  i.published ? (
                    <Link key={i.id} href={i.href} className={s.chip}>
                      {i.name}
                    </Link>
                  ) : (
                    <span key={i.id} className={s.chip}>
                      {i.name}
                    </span>
                  ),
                )}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Specialists */}
      {people.length > 0 ? (
        <section className={`${s.sec} ${s.cloud}`}>
          <div className="bp-shell">
            <div className={s.who}>
            <div className={s.whoText}>
              <h2 className={s.h2}>
                  Who you would <em>work with.</em>
                </h2>
              <p className={s.lede}>Specialists whose discipline matches this work. Open a profile to see their stack and record.</p>
              <Link href="/team" className={s.more}>
                Meet the whole team →
              </Link>
            </div>
            <div className={s.people} data-n={people.length}>
              {people.map((person) => (
                <PersonCard key={person.id} person={person} line={person.role} />
              ))}
            </div>
            </div>
          </div>
        </section>
      ) : null}

      <Reviews projectIds={cap.evidence.map((e) => e.slug)} projectHref={workHref} />

      {/* 5. Price and action */}
      <section className={s.sec}>
        <div className="bp-shell">
          <Build
            capabilityId={cap.id}
            title="Need this on your product?"
            lede={`${cap.need} starts with ${rung.name}, at a published price that is the same for everyone.`}
            href={start}
            action={ACTION}
          />
        </div>
      </section>

      {/* 6. Other capabilities */}
      <section className={`${s.sec} ${s.cloud}`}>
        <div className="bp-shell">
          <div className={s.head}>
            <h2 className={s.h2}>Other capabilities</h2>
            <Link href="/missions" className={s.more}>
              All capabilities →
            </Link>
          </div>
          <div className={s.others}>
            {capabilities
              .filter((c) => c.id !== cap.id)
              .map((c) => (
                <Link key={c.id} href={capabilityHref(c.id)} className={s.other}>
                  {c.need} <span aria-hidden="true">→</span>
                </Link>
              ))}
          </div>
        </div>
      </section>

      <StickyBar label={cap.need} sub={`Starts with ${rung.name}`} href={start} action={ACTION} />
      <Reveal />
    </article>
  );
}
