import Link from "next/link";
import { specialists } from "@/content/specialists";
import { lots } from "@/content/lots";
import { Directory, type DirectoryItem } from "./Directory";
import { PersonCard } from "./PersonCard";
import { contributionsOf } from "./data";
import { expertiseGroups, expertiseOf } from "./expertise";

const leadId = "aneeb";

function items(): DirectoryItem[] {
  return specialists.map((person) => {
    const entries = contributionsOf(person);
    const text = [
      person.name,
      person.role,
      ...person.focus,
      ...person.stack,
      ...person.domains,
      ...entries.map((entry) => entry.org),
      ...entries.map((entry) => entry.lot?.client ?? ""),
    ]
      .join(" · ")
      .toLowerCase();
    return {
      id: person.id,
      text,
      groups: expertiseOf(person),
      lead: person.id === leadId,
      card: <PersonCard person={person} lead={person.id === leadId} />,
    };
  });
}

/**
 * The people directory: a short header, then search, expertise filters and
 * every person as a profile card.
 */
export function TeamIndex() {
  const list = items();
  const groups = expertiseGroups.map((group) => ({
    id: group.id,
    label: group.label,
    count: list.filter((item) => item.groups.includes(group.id)).length,
  }));
  const available = specialists.filter((person) => person.availability === "available").length;

  return (
    <div className="bp-page bpp">
      <header className="bp-shell bpp-top">
        <div className="bpp-top-copy">
          <h1 className="bpp-title">
            The people who would <em>build your product.</em>
          </h1>
          <p className="bp-lede">
            {specialists.length} people in Lahore, each with a public profile of what they have
            actually shipped. Find someone by expertise, technology or project.
          </p>
        </div>
        <dl className="bpp-top-facts">
          <div>
            <dt>People</dt>
            <dd>{specialists.length}</dd>
          </div>
          <div>
            <dt>Published projects</dt>
            <dd>{lots.length}</dd>
          </div>
          <div>
            <dt>Listed as available</dt>
            <dd>{available}</dd>
          </div>
        </dl>
      </header>

      <section className="bp-shell bpp-dir-wrap" aria-label="People directory">
        <Directory items={list} groups={groups} />
        <p className="bpp-note">
          Availability is what each profile states. It is published by hand and is not a live
          status.
        </p>
      </section>

      <section className="bp-shell bpp-end" aria-labelledby="bpp-end-title">
        <div className="bpp-end-card">
          <div>
            <h2 id="bpp-end-title" className="bpp-end-title">
              Tell us what you are building. See who would be named on it.
            </h2>
            <p>
              Six questions, no account. You get the mission closest to what you describe, the
              engineers already named on it, and the published price.
            </p>
          </div>
          <div className="bpp-end-actions">
            <Link href="/start" className="bp-btn bp-btn-pulse">
              Start a project
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <Link href="/work" className="bp-btn bp-btn-quiet">
              See the work
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
