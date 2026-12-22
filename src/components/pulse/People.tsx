import Link from "next/link";
import { getSpecialist, specialists } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { InView } from "./InView";
import { Portrait } from "./Portrait";

/** Eight of the twelve on the homepage; the directory holds everyone. */
const shown = ["aneeb", "fizza", "najiullah", "zaira", "hassan", "mehak", "suhaib", "moiz"].map(
  getSpecialist,
);

/** Where they have worked, from their own profile. */
function projects(person: Specialist) {
  const orgs = person.record
    .map((entry) => entry.org)
    .filter((org) => org !== "Breakthrough Pulse");
  return orgs.length > 0 ? orgs.join(" · ") : null;
}

/**
 * People. Each card is one person: a portrait (or their initials where no
 * photograph is published), their role, what they specialise in and the
 * products they have worked on. Every card opens a public profile.
 */
export function People() {
  return (
    <div className="bp-under-white">
      <section id="people" className="bp-block bp-sheet bp-sheet-mist" aria-labelledby="bp-people-title">
        <div className="bp-shell">
          <InView className="bp-head-row">
            <div className="bp-head">
              <p className="bp-label">People</p>
              <h2 id="bp-people-title" className="bp-display">
                You meet your engineers before you sign anything.
              </h2>
              <p className="bp-lede">
                {specialists.length} people in Lahore, each with a public profile of what they
                have actually shipped. No anonymous bench.
              </p>
            </div>
            <Link href="/team" className="bp-link">
              All {specialists.length} people
            </Link>
          </InView>

          <ul className="bp-crew">
            {shown.map((person, i) => (
              <InView as="li" key={person.id} delay={(i % 4) * 60}>
                <Link href={`/team/${person.id}`} className="bp-member">
                  <Portrait
                    person={person}
                    sizes="(max-width: 560px) 84px, (max-width: 1100px) 44vw, 300px"
                    className="bp-member-face"
                  />
                  <span className="bp-member-body">
                    <span className="bp-member-name">{person.name}</span>
                    <span className="bp-member-role">{person.role}</span>
                  </span>
                  <span className="bp-chips">
                    {person.focus.slice(0, 2).map((item) => (
                      <span key={item} className="bp-chip">
                        {item}
                      </span>
                    ))}
                  </span>
                  {projects(person) ? (
                    <span className="bp-member-on">{projects(person)}</span>
                  ) : null}
                </Link>
              </InView>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
