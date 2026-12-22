import Link from "next/link";
import type { Specialist } from "@/content/types";
import { Portrait } from "@/components/pulse/Portrait";
import { Poster } from "@/components/pulse/Poster";
import { Artwork, accentOf } from "./Artwork";
import { availabilityOf, contributionsOf, type Contribution } from "./data";

function Project({ entry, detail }: { entry: Contribution; detail?: boolean }) {
  const body = (
    <>
      {entry.lot ? (
        <span className="bpp-thumb">
          <Poster lot={entry.lot} />
        </span>
      ) : (
        <span className="bpp-thumb bpp-thumb-plain" aria-hidden="true">
          {entry.org.charAt(0)}
        </span>
      )}
      <span className="bpp-project-text">
        <span className="bpp-project-org">{entry.org}</span>
        {detail ? <span className="bpp-project-line">{entry.line}</span> : null}
      </span>
    </>
  );
  return (
    <li>
      {entry.lot ? (
        <Link href={`/work/${entry.lot.slug}`} className="bpp-project is-link">
          {body}
        </Link>
      ) : (
        <span className="bpp-project">{body}</span>
      )}
    </li>
  );
}

/**
 * One person in the directory. The whole card opens the profile; the
 * projects inside it are their own links to the published work.
 */
export function PersonCard({ person, lead = false }: { person: Specialist; lead?: boolean }) {
  const entries = contributionsOf(person);
  const chips = lead ? person.focus : person.focus.slice(0, 3);
  const more = person.focus.length - chips.length;
  const titleId = `bpp-person-${person.id}`;

  return (
    <article
      className={`bpp-card bpp-accent-${accentOf(person)}${lead ? " is-lead" : ""}`}
      aria-labelledby={titleId}
    >
      <div className="bpp-card-band">
        <Artwork person={person} band={!lead} />
        <span className="bpp-avail">{availabilityOf(person)}</span>
      </div>

      <div className="bpp-card-body">
        <div className="bpp-card-id">
          <Portrait
            person={person}
            sizes={lead ? "(max-width: 700px) 76px, 132px" : "76px"}
            className="bpp-card-face"
          />
          <div className="bpp-card-who">
            <h2 id={titleId} className="bpp-card-name">
              {person.name}
            </h2>
            <p className="bpp-card-role">{person.role}</p>
          </div>
        </div>

        {lead ? <p className="bpp-card-bio">{person.bio}</p> : null}

        <ul className="bp-chips bpp-card-chips" aria-label="Specializations">
          {chips.map((item) => (
            <li key={item} className="bp-chip">
              {item}
            </li>
          ))}
          {more > 0 ? (
            <li className="bp-chip bpp-chip-more" aria-label={`and ${more} more`}>
              +{more}
            </li>
          ) : null}
        </ul>

        {lead ? (
          <blockquote className="bpp-card-quote">
            <p>&ldquo;{person.philosophy}&rdquo;</p>
          </blockquote>
        ) : null}

        <div className="bpp-card-work">
          <p className="bpp-card-sub">Projects</p>
          <ul className="bpp-projects">
            {entries.map((entry) => (
              <Project key={entry.org} entry={entry} detail={lead} />
            ))}
          </ul>
        </div>

        <div className="bpp-card-foot">
          <span className="bpp-card-years">{person.years}</span>
          <Link
            href={`/team/${person.id}`}
            className="bpp-card-open"
            aria-label={`View profile: ${person.name}`}
          >
            View profile
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
