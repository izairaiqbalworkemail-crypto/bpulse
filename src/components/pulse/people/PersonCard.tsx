import Link from "next/link";
import type { Specialist } from "@/content/types";
import { affiliationOf } from "@/content/specialists";
import { Portrait } from "@/components/pulse/Portrait";
import { Artwork, accentOf } from "./Artwork";
import { contributionsOf } from "./data";

export function PortraitPlate({ person }: { person: Specialist }) {
  const small = person.id === "aneeb" || person.id === "hamza";
  return (
    <div
      className={`bpp-plate bpp-accent-${accentOf(person)}${small ? " is-small" : ""}${person.photo ? "" : " is-monogram"}`}
    >
      <Artwork person={person} />
      <Portrait
        person={person}
        sizes={small ? "254px" : "(max-width: 680px) 196px, 320px"}
        className="bpp-plate-face"
      />
    </div>
  );
}

/** The large portrait stays beside the directory as you browse on desktop. */
export function PersonPreview({ person }: { person: Specialist }) {
  const credits = contributionsOf(person);
  return (
    <article className="bpp-preview">
      <PortraitPlate person={person} />
      <div className="bpp-preview-copy">
        <p className="bpp-kicker">{affiliationOf(person)}</p>
        <h2 className="bpp-h2">
          <Link href={`/team/${person.id}`}>
            {person.name} <span aria-hidden="true">↗</span>
          </Link>
        </h2>
        <p>{person.bio}</p>
        {credits.length > 0 && (
          <ul className="bpp-preview-work" aria-label="Project credits">
            {credits.map(({ project }) => (
              <li key={project.id}>
                <Link href={`/work/${project.id}`} className="bp-link">
                  {project.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

/** A whole row is a single link. The direct directory uses the same roster. */
export function PersonCard({
  person,
  direct = false,
}: {
  person: Specialist;
  direct?: boolean;
}) {
  const affiliation = affiliationOf(person);
  return (
    <Link
      className={`bpp-person bpp-accent-${accentOf(person)}`}
      href={`/${direct ? "direct" : "team"}/${person.id}`}
    >
      <Portrait person={person} sizes="72px" className="bpp-person-face" />
      <div className="bpp-person-name">
        <h2>{person.name}</h2>
        <p>{person.role}</p>
        {affiliation === "Past association" && (
          <span className="bpp-history">{affiliation}</span>
        )}
      </div>
      <span className="bpp-person-tags">
        {person.focus.slice(0, 2).join(" · ")}
      </span>
      <span className="bpp-person-arrow" aria-hidden="true">
        →
      </span>
    </Link>
  );
}
