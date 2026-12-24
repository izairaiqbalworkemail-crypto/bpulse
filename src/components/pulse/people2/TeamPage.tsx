import Link from "next/link";
import { stats } from "@/content/knowledge";
import { Trail } from "@/components/Trail";
import { Portrait } from "../Portrait";
import { expertiseGroups, expertiseOf } from "../people/directory-groups";
import { directory, discipline, portfolioFor } from "../people/portfolio";
import { ActionBar, Arrow } from "./ActionBar";
import { Reveal } from "./Reveal";
import { Wall, type WallPerson } from "./Wall";
import { ACTION, startHref } from "./routes";
import s from "./people.module.css";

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
      projects: picks.map(({ project, credit }) => ({
        id: project.id,
        credit: Boolean(credit),
      })),
      portrait: (
        <Portrait
          person={person}
          sizes="(max-width: 640px) 46vw, (max-width: 1100px) 31vw, 320px"
        />
      ),
    };
  });
  const disciplines = expertiseGroups
    .filter((group) => people.some((p) => p.groups.includes(group.id)))
    .map(({ id, label }) => ({ id, label }));
  const technologies = [...new Set(people.flatMap((p) => p.stack))].sort(
    (a, b) => a.localeCompare(b, "en"),
  );

  return (
    <div className={`bp-page ${s.page}`}>
      <header className={`bp-shell ${s.top}`}>
        <Trail items={[{ name: "Team" }]} />
        <h1 className={s.h1}>
          Meet the <em>people.</em>
        </h1>
        <div className={s.topSide}>
          <p className={s.lede}>
            {stats.people} specialists in the studio’s network. Filter by
            discipline or technology, then open a profile.
          </p>
          <Link href={startHref()} className={s.go}>
            {ACTION} <Arrow />
          </Link>
        </div>
      </header>

      <section className="bp-shell" aria-label="People directory">
        <Wall
          people={people}
          disciplines={disciplines}
          technologies={technologies}
          projects={Array.from(projects, ([id, label]) => ({ id, label }))}
        />
      </section>

      <section className={s.close} aria-labelledby="team-close">
        <div className={`bp-shell ${s.closeIn}`}>
          <Reveal className={s.closeSay}>
            <h2 id="team-close" className={s.h2}>
              Need a mix of skills?
            </h2>
            <p>
              Share the goal. The studio confirms who fits before any work
              begins.
            </p>
            <Link href={startHref()} className={`${s.go} ${s.goLight}`}>
              {ACTION} <Arrow />
            </Link>
          </Reveal>
          <ul className={s.orbit} aria-hidden="true">
            {directory.map((person) => (
              <li key={person.id}>
                <Portrait person={person} sizes="96px" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ActionBar href={startHref()} label={ACTION} />
    </div>
  );
}
