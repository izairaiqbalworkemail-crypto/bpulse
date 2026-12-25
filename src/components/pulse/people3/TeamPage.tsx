import Link from "next/link";
import { stats, publishedTechnologies } from "@/content/knowledge";
import { ladder } from "@/content/ladder";
import { Trail } from "@/components/Trail";
import { Portrait } from "../Portrait";
import { expertiseGroups, expertiseOf } from "../people/directory-groups";
import { directory, discipline, portfolioFor } from "../people/portfolio";
import { ActionBar, Arrow } from "../people2/ActionBar";
import { Reveal } from "../people2/Reveal";
import page from "../people2/people.module.css";
import { SkillLink, Wall, type WallPerson } from "./Wall";
import { ACTION, startHref, teamHref } from "./routes";
import b from "./base.module.css";
import s from "./team.module.css";

const FACES = 4;

export function TeamPage() {
  const projects = new Map<string, string>();
  const people: WallPerson[] = directory.map((person) => {
    const picks = portfolioFor(person);
    picks.forEach(({ project }) => projects.set(project.id, project.name));
    return {
      id: person.id,
      name: person.name,
      role: discipline(person),
      strengths: person.focus,
      groups: expertiseOf(person),
      stack: person.stack,
      projects: picks.map(({ project, credit }) => ({ id: project.id, credit: Boolean(credit) })),
      portrait: (
        <Portrait person={person} sizes="(max-width: 640px) 46vw, (max-width: 1100px) 31vw, 320px" />
      ),
    };
  });
  const groups = expertiseGroups
    .map((group) => ({
      id: group.id,
      label: group.label,
      members: directory.filter((person) => expertiseOf(person).includes(group.id)),
    }))
    .filter((group) => group.members.length);
  const technologies = [...new Set(people.flatMap((p) => p.stack))].sort((a, b) =>
    a.localeCompare(b, "en"),
  );
  const read = ladder[0];

  return (
    <div className={`bp-page ${page.page} ${b.root}`}>
      {/* ── First screen: the people themselves, edge to edge ── */}
      <header className={`${b.ink} ${s.hero}`}>
        <div className={`bp-shell ${s.heroTop}`}>
          <div className={b.crumb}>
            <Trail items={[{ name: "Team" }]} />
          </div>
          <h1 className={`${b.h1} ${s.title}`}>
            The people who <em>build it.</em>
          </h1>
          <div className={s.heroSide}>
            <p className={b.lede}>
              {stats.people} specialists in the studio’s network. Filter by discipline or
              technology, then open a profile.
            </p>
            <Link href={startHref()} className={page.go}>
              {ACTION} <Arrow />
            </Link>
          </div>
        </div>
        <ul className={s.lineup} aria-label="Everyone in the directory">
          {directory.map((person, n) => (
            <li key={person.id} className={b.rise} style={{ "--d": `${120 + n * 45}ms` } as React.CSSProperties}>
              <Link href={teamHref(person.id)} aria-label={`${person.name}, ${discipline(person)}`}>
                <Portrait person={person} sizes="(max-width: 760px) 17vw, 9vw" />
                <span aria-hidden="true">{person.name.split(" ")[0]}</span>
              </Link>
            </li>
          ))}
          <li className={`${b.rise} ${s.count}`} style={{ "--d": `${120 + directory.length * 45}ms` } as React.CSSProperties}>
            <a href="#people">
              <b>{stats.people}</b>
              <span>See everyone</span>
            </a>
          </li>
        </ul>
      </header>

      {/* ── The directory ── */}
      <section id="people" tabIndex={-1} className={`bp-shell ${s.directory}`} aria-label="People directory">
        <Wall
          people={people}
          disciplines={groups.map(({ id, label }) => ({ id, label }))}
          technologies={technologies}
          projects={Array.from(projects, ([id, label]) => ({ id, label }))}
        />
      </section>

      {/* ── By discipline ── */}
      <section className={`${b.sec} ${b.mist}`} aria-labelledby="by-skill">
        <div className="bp-shell">
          <div className={b.head}>
            <h2 id="by-skill" className={b.h2}>
              Find people <em>by discipline.</em>
            </h2>
            <p className={b.lede}>
              Each group is matched from the terms on a person’s own profile.
            </p>
          </div>
          <ul className={s.skills}>
            {groups.map((group, n) => (
              <Reveal as="li" key={group.id} delay={(n % 4) * 60}>
                <SkillLink skill={group.id} className={s.skill}>
                  <span className={s.skillCount}>
                    {group.members.length}
                    <small>{group.members.length === 1 ? "person" : "people"}</small>
                  </span>
                  <span className={s.skillName}>{group.label}</span>
                  <span className={s.faces} aria-hidden="true">
                    {group.members.slice(0, FACES).map((person) => (
                      <Portrait key={person.id} person={person} sizes="48px" />
                    ))}
                    {group.members.length > FACES ? <i>+{group.members.length - FACES}</i> : null}
                  </span>
                </SkillLink>
              </Reveal>
            ))}
            <Reveal as="li" delay={(groups.length % 4) * 60}>
              <Link href="/technologies" className={`${s.skill} ${s.skillInk}`}>
                <span className={s.skillCount}>
                  {publishedTechnologies.length}
                  <small>technologies</small>
                </span>
                <span className={s.skillName}>Browse by technology</span>
                <Arrow />
              </Link>
            </Reveal>
          </ul>
        </div>
      </section>

      {/* ── One action ── */}
      <section className={`${b.close} ${b.blue}`} aria-labelledby="team-close">
        <div className={`bp-shell ${b.closeIn}`}>
          <Reveal className={b.closeSay}>
            <h2 id="team-close" className={b.h2}>
              Need a mix of skills?
            </h2>
            <p className={b.lede}>
              Share the goal. The studio confirms who fits before any work begins.
            </p>
            <Link href={startHref()} className={`${page.go} ${page.goLight}`}>
              {ACTION} <Arrow />
            </Link>
          </Reveal>
          <Reveal>
            <Link href={read.href} className={b.ticket}>
              <b>
                {read.name} · {read.price}
              </b>
              <span>
                {read.meter}. {read.credit}
              </span>
              <Arrow />
            </Link>
          </Reveal>
        </div>
      </section>

      <ActionBar href={startHref()} label={ACTION} />
    </div>
  );
}
