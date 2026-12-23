import Link from "next/link";
import { affiliationOf, specialists } from "@/content/specialists";
import { capabilities } from "@/content/capabilities";
import { Directory, type DirectoryItem } from "./Directory";
import { PersonCard, PersonPreview } from "./PersonCard";
import { contributionsOf } from "./data";
import { expertiseOf } from "./expertise";

function items(): DirectoryItem[] {
  return specialists.map((person) => {
    const groups = expertiseOf(person);
    const text = [
      person.name,
      person.role,
      affiliationOf(person),
      ...person.focus,
      ...person.stack,
      ...person.domains,
      ...groups.map((group) => group.need),
      ...contributionsOf(person).map(({ project }) => project.name),
    ]
      .join(" · ")
      .toLowerCase();
    return {
      id: person.id,
      text,
      groups: groups.map((group) => group.id),
      card: <PersonCard person={person} direct />,
      preview: <PersonPreview person={person} />,
    };
  });
}

export function EnquiryIndex() {
  const list = items();
  const groups = capabilities
    .map((group) => ({
      id: group.id,
      label: group.need,
      count: list.filter((item) => item.groups.includes(group.id)).length,
    }))
    .filter((group) => group.count);

  return (
    <div className="bp-page bpp bpp-enquiries">
      <header className="bp-shell bpp-top">
        <h1 className="bpp-title">
          Who is your <em>brief for?</em>
        </h1>
        <p className="bp-lede">
          Choose a specialist to open a short set of questions about their area
          of work. The studio reviews your answers and replies by email.
        </p>
      </header>
      <section className="bp-shell" aria-label="Select an enquiry">
        <Directory items={list} groups={groups} direct />
      </section>
      <section className="bp-shell bpp-end" aria-labelledby="bpp-end-title">
        <div className="bpp-end-card">
          <div>
            <h2 id="bpp-end-title" className="bpp-h2">
              Need a recommendation?
            </h2>
            <p>
              Tell us what you want to build. We’ll help you find the right
              expertise and confirm who is available.
            </p>
          </div>
          <div className="bpp-end-actions">
            <Link href="/start" className="bp-btn bp-btn-pulse">
              Start a project{" "}
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <Link href="/team" className="bp-btn bp-btn-quiet">
              Browse profiles
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
