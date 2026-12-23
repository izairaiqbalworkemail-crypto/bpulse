import Link from "next/link";
import type { Specialist } from "@/content/types";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import { affiliationOf } from "@/content/specialists";
import { firstNameOf } from "./data";
import { discipline, portfolioFor } from "./portfolio";

export function PersonCard({ person }: { person: Specialist }) {
  const url = "/team/" + person.id;
  const picks = portfolioFor(person);
  return (
    <article className="pf-card" data-person={person.id}>
      <Link
        href={url}
        className="pf-open"
        aria-label={`View profile: ${person.name}`}
      >
        <div className="pf-photo">
          <Portrait
            person={person}
            sizes="(max-width: 630px) 92vw, (max-width:960px) 45vw, 400px"
          />
          <span className="pf-arrow" aria-hidden>
            ↗
          </span>
        </div>
        <h2>{person.name}</h2>
        <p>{discipline(person)}</p>
      </Link>
      <div className="bp-chips">
        {person.focus.slice(0, 2).map((s) => (
          <span key={s} className="bp-chip">
            {s}
          </span>
        ))}
      </div>
      <div className="pf-card-bottom">
        <div className="pf-mini" aria-label="Portfolio links">
          {picks.map(({ project, credit }) => (
            <Link
              key={project.id}
              href={"/work/" + project.id}
              title={
                project.name +
                (credit ? " · Project credit" : " · Related study")
              }
              aria-label={
                project.name +
                (credit ? " · Project credit" : " · Related study")
              }
            >
              <ProjectCover project={project} />
            </Link>
          ))}
        </div>
        <Link href={url + "#ask"} className="pf-ask-link">
          Ask about {firstNameOf(person)} <span aria-hidden>↗</span>
        </Link>
      </div>
      <span className="bp-sr">{affiliationOf(person)}</span>
    </article>
  );
}
