import Link from "next/link";
import { getProject } from "@/content/projects";
import { findSpecialist } from "@/content/specialists";
import {
  reviewsForPerson,
  reviewsForProject,
  reviewsForProjects,
  type Review,
} from "@/content/reviews";
import s from "./w3.module.css";

/**
 * Real client reviews, and nothing else.
 *
 * Reads src/content/reviews.ts. While no verified review matches, this
 * component returns null: no heading, no empty state, no placeholder. Place it
 * on a page once and reviews appear there when the owner adds them.
 *
 * Pass one of: a project id, a list of project ids (a capability's or an
 * industry's projects), or a person id.
 */
export function Reviews({
  projectId,
  projectIds,
  personId,
  title = "What clients said",
  projectHref = (id: string) => `/work/${id}`,
}: {
  projectId?: string;
  projectIds?: string[];
  personId?: string;
  title?: string;
  projectHref?: (id: string) => string;
}) {
  const items: Review[] = projectId
    ? reviewsForProject(projectId)
    : projectIds
      ? reviewsForProjects(projectIds)
      : personId
        ? reviewsForPerson(personId)
        : [];
  if (items.length === 0) return null;

  return (
    <section className={s.sec} aria-label={title}>
      <div className="bp-shell">
        <div className={s.head}>
          <h2 className={s.h2}>{title}</h2>
        </div>
        <div className={s.reviews}>
          {items.map((r) => {
            const person = r.personId ? findSpecialist(r.personId) : undefined;
            return (
              <figure key={r.sourceUrl + r.name} className={s.review} data-rv>
                <blockquote>{r.quote}</blockquote>
                <figcaption>
                  <strong>{r.name}</strong>
                  <span>
                    {r.role}, {r.company}
                  </span>
                  {r.projectId && !projectId ? (
                    <Link href={projectHref(r.projectId)}>About {getProject(r.projectId).name}</Link>
                  ) : null}
                  {person && !personId ? (
                    <Link href={`/team/${person.id}`}>Worked with {person.name}</Link>
                  ) : null}
                  <a href={r.sourceUrl} className={s.reviewSource} rel="noopener nofollow">
                    Read the original ↗
                  </a>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
