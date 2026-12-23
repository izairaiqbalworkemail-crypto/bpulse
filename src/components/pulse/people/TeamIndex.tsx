import Link from "next/link";
import { affiliationOf } from "@/content/specialists";
import { capabilitiesForPerson } from "@/content/capabilities";
import { Directory } from "./TeamGrid";
import { PersonCard } from "./TeamCard";
import { expertiseGroups, expertiseOf } from "./directory-groups";
import { directory, portfolioFor } from "./portfolio";

export function TeamIndex() {
  const projects = new Map<string, string>();
  const list = directory.map((person) => {
    const picks = portfolioFor(person);
    picks.forEach(({ project }) => projects.set(project.id, project.name));
    const text = [
      person.name,
      person.role,
      affiliationOf(person),
      ...person.focus,
      ...person.stack,
      ...person.domains,
      ...capabilitiesForPerson(person.id).map((c) => c.need),
      ...picks.map(({ project }) => project.name),
    ]
      .join(" · ")
      .toLowerCase();
    return {
      id: person.id,
      text,
      groups: expertiseOf(person),
      projects: picks.map(({ project, credit }) => ({
        id: project.id,
        credit: Boolean(credit),
      })),
      card: <PersonCard person={person} />,
    };
  });
  const groups = expertiseGroups
    .map(({ id, label }) => ({
      id,
      label,
      count: list.filter((item) => item.groups.includes(id)).length,
    }))
    .filter((g) => g.count);
  return (
    <div className="bp-page pf">
      <header className="bp-shell pf-head">
        <div>
          <p className="bp-label">People</p>
          <h1 className="bp-page-title">
            Meet the <em>studio.</em>
          </h1>
        </div>
        <p>
          Find a specialist by skill or project. Explore their work, ask a
          question or request an introduction.
        </p>
      </header>
      <section className="bp-shell" aria-label="People directory">
        <Directory
          items={list}
          groups={groups}
          projects={Array.from(projects, ([id, name]) => ({ id, name })).sort(
            (a, b) => a.name.localeCompare(b.name)
          )}
        >
          <section className="pf-outro">
            <div>
              <h2>Need a mix of skills?</h2>
              <p>
                Share your goal. We’ll confirm the right people and their
                availability.
              </p>
            </div>
            <Link className="bp-btn bp-btn-pulse" href="/start">
              Start a project <span aria-hidden>→</span>
            </Link>
            <Link className="bp-link" href="/missions">
              Explore capabilities
            </Link>
          </section>
        </Directory>
      </section>
    </div>
  );
}
