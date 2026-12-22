import Link from "next/link";
import { specialists } from "@/content/specialists";
import { crewAttach, crewJourney } from "@/content/crew-lines";
import { brand } from "@/config/brand";
import type { Specialist } from "@/content/types";
import { InView } from "@/components/pulse/InView";
import { Portrait } from "@/components/pulse/Portrait";
import { Poster } from "@/components/pulse/Poster";
import { Artwork, accentOf } from "./Artwork";
import { ShareActions } from "./ShareActions";
import {
  addressOf,
  availabilityOf,
  contributionsOf,
  firstNameOf,
  hostOf,
  namedReviews,
  portraitLimit,
  type Contribution,
} from "./data";

function Arrow() {
  return (
    <span className="bp-btn-arrow" aria-hidden="true">
      →
    </span>
  );
}

/** The introduction: who this is, at a glance, and what to do next. */
function Intro({ person, projects }: { person: Specialist; projects: number }) {
  const first = firstNameOf(person);
  const limit = portraitLimit(person);
  const size = limit === 0 ? "none" : limit <= 280 ? "small" : "full";
  const sizes =
    size === "small" ? "(max-width: 940px) 132px, 240px" : "(max-width: 940px) 132px, 320px";

  return (
    <header className="bp-shell bpp-intro">
      <nav className="bpp-crumb" aria-label="Breadcrumb">
        <Link href="/team">People</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{person.name}</span>
      </nav>

      <div className="bpp-intro-grid">
        <div className="bpp-intro-copy">
          <p className="bpp-intro-role">{person.role}</p>
          <h1 className="bpp-title bpp-intro-name">{person.name}</h1>
          <p className="bpp-intro-bio">{person.bio}</p>

          <dl className="bpp-facts">
            <div>
              <dt>Experience</dt>
              <dd>{person.years}</dd>
            </div>
            <div>
              <dt>Availability, as published</dt>
              <dd>{availabilityOf(person)}</dd>
            </div>
            <div>
              <dt>Projects on this profile</dt>
              <dd>{projects}</dd>
            </div>
          </dl>

          <div className="bpp-intro-actions">
            <Link href="/start" className="bp-btn bp-btn-pulse">
              Start a project with {first}
              <Arrow />
            </Link>
            <ShareActions url={`${brand.url}/team/${person.id}`} name={first} />
          </div>
        </div>

        <div className={`bpp-plate bpp-plate-${size}`}>
          <Artwork person={person} />
          <Portrait person={person} sizes={sizes} className="bpp-plate-face" />
        </div>
      </div>
    </header>
  );
}

/** Focus, stack and domains, as the profile publishes them. */
function Expertise({ person }: { person: Specialist }) {
  const first = firstNameOf(person);
  const groups = [
    { title: "Focus", note: `What ${first} is brought in for`, items: person.focus, tone: "bp-chip-mist" },
    { title: "Stack", note: "Technologies and tools", items: person.stack, tone: "" },
    { title: "Domains", note: "Where the work has been", items: person.domains, tone: "bp-chip-mint" },
  ].filter((group) => group.items.length > 0);

  return (
    <section className="bpp-sec" aria-labelledby="bpp-exp-title">
      <div className="bp-shell">
        <InView className="bp-head">
          <h2 id="bpp-exp-title" className="bpp-h2">
            Expertise
          </h2>
        </InView>
        <InView className="bpp-exp">
          {groups.map((group) => (
            <div key={group.title} className="bpp-exp-group">
              <h3>{group.title}</h3>
              <p>{group.note}</p>
              <ul className="bp-chips">
                {group.items.map((item) => (
                  <li key={item} className={`bp-chip bpp-chip-l ${group.tone}`}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </InView>
      </div>
    </section>
  );
}

function WorkCard({ entry, first }: { entry: Contribution; first: string }) {
  return (
    <article className="bpp-work">
      {entry.lot ? (
        <Link
          href={`/work/${entry.lot.slug}`}
          className="bpp-work-art"
          tabIndex={-1}
          aria-hidden="true"
        >
          <Poster lot={entry.lot} />
        </Link>
      ) : (
        <span className="bpp-work-art bpp-work-type" aria-hidden="true">
          <span>{entry.org}</span>
        </span>
      )}
      <div className="bpp-work-body">
        <h3 className="bpp-work-org">{entry.org}</h3>
        {entry.lot ? <p className="bpp-work-kind">{entry.lot.title}</p> : null}
        <p className="bpp-work-line">
          <span className="bpp-work-by">{first}&rsquo;s part</span>
          {entry.line}
        </p>
        {entry.lot ? (
          <Link href={`/work/${entry.lot.slug}`} className="bp-link bpp-work-link">
            View the project
          </Link>
        ) : entry.url ? (
          <a
            href={entry.url}
            className="bpp-work-ext"
            target="_blank"
            rel="noopener noreferrer"
          >
            {hostOf(entry.url)}
            <span aria-hidden="true"> ↗</span>
            <span className="bp-sr"> (opens in a new tab)</span>
          </a>
        ) : null}
      </div>
    </article>
  );
}

/** What they did, project by project, with the project's cover. */
function Work({ person, entries }: { person: Specialist; entries: Contribution[] }) {
  const first = firstNameOf(person);
  const journey = crewJourney[person.id];
  const covers = entries.filter((entry) => entry.lot).length;
  return (
    <section className="bpp-sec bpp-sec-white bp-sheet" aria-labelledby="bpp-work-title">
      <div className="bp-shell">
        <InView className="bp-head">
          <h2 id="bpp-work-title" className="bpp-h2">
            Work {first} has contributed to
          </h2>
          {journey ? <p className="bp-lede">{journey}</p> : null}
        </InView>
        <ul className={`bpp-works bpp-works-${Math.min(entries.length, 3)}${covers === 0 ? " is-plain" : ""}`}>
          {entries.map((entry, i) => (
            <InView as="li" key={entry.org} delay={i * 70} className="bpp-works-cell">
              <WorkCard entry={entry} first={first} />
            </InView>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Their philosophy, and how they work with a client. */
function Approach({ person }: { person: Specialist }) {
  const first = firstNameOf(person);
  const attach = crewAttach[person.id] ?? [];
  return (
    <section className="bpp-sec" aria-label={`How ${first} works`}>
      <div className="bp-shell bpp-approach">
        <InView as="figure" className="bpp-quote">
          <svg viewBox="0 0 40 30" aria-hidden="true" focusable="false" className="bpp-quote-mark">
            <path d="M0 30V17C0 7 5 1 15 0v6c-5 1-7 4-7 9h7v15H0Zm23 0V17C23 7 28 1 38 0v6c-5 1-7 4-7 9h7v15H23Z" />
          </svg>
          <blockquote>
            <p>{person.philosophy}</p>
          </blockquote>
          <figcaption>
            {person.name}, {person.role}
          </figcaption>
        </InView>

        <InView className="bpp-with" delay={80}>
          {attach.length > 0 ? (
            <>
              <h2 className="bpp-h3">Working with {first}</h2>
              <ul className="bpp-with-list">
                {attach.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </>
          ) : null}
          <div className="bpp-about">
            <h2 className="bpp-h3">Write to {first} about</h2>
            <p>{person.writeAbout}</p>
          </div>
        </InView>
      </div>
    </section>
  );
}

/** Reviews, only where a person or a client company put a name to it. */
function Reviews({ person }: { person: Specialist }) {
  const reviews = namedReviews(person);
  if (reviews.length === 0) return null;
  return (
    <section className="bpp-sec bpp-sec-tight" aria-labelledby="bpp-rev-title">
      <div className="bp-shell">
        <InView className="bp-head">
          <h2 id="bpp-rev-title" className="bpp-h2">
            What clients said
          </h2>
        </InView>
        <ul className={`bpp-revs bpp-revs-${Math.min(reviews.length, 2)}`}>
          {reviews.map((review, i) => (
            <InView as="li" key={review.quote} delay={i * 70} className="bpp-rev">
              <blockquote>
                <p>{review.quote}</p>
              </blockquote>
              <p className="bpp-rev-by">
                <strong>{review.name}</strong>
                <span>
                  {review.role}
                  {review.source ? ` · ${review.source}` : ""}
                </span>
              </p>
            </InView>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The next step, and the professional links this person publishes. */
function Contact({ person }: { person: Specialist }) {
  const first = firstNameOf(person);
  const links = [
    { label: "LinkedIn", url: person.linkedin },
    { label: "GitHub", url: person.github },
    { label: "Upwork", url: person.upwork },
  ].filter((link): link is { label: string; url: string } => Boolean(link.url && link.url.trim()));

  return (
    <section className="bpp-sec bpp-sec-tight" aria-labelledby="bpp-contact-title">
      <div className="bp-shell">
        <InView className="bpp-contact">
          <div className="bpp-contact-copy">
            <h2 id="bpp-contact-title" className="bpp-h2">
              Put {first} on your product.
            </h2>
            <p>
              Six questions, no account. You see the people who would be named on the work and the
              published price before you talk to anyone.
            </p>
          </div>
          <div className="bpp-contact-actions">
            <Link href="/start" className="bp-btn bp-btn-pulse">
              Start a project with {first}
              <Arrow />
            </Link>
            <Link href={`/direct/${person.id}`} className="bp-btn bpp-btn-ghost">
              Write to {first} directly
            </Link>
          </div>
          {links.length > 0 ? (
            <ul className="bpp-links" aria-label={`${first}'s professional links`}>
              {links.map((link) => (
                <li key={link.label}>
                  <a href={link.url} target="_blank" rel="noopener noreferrer me">
                    <span>{link.label}</span>
                    {addressOf(link.url)}
                    <span aria-hidden="true"> ↗</span>
                    <span className="bp-sr"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </InView>
      </div>
    </section>
  );
}

function Neighbour({ person, dir }: { person: Specialist; dir: "Previous" | "Next" }) {
  return (
    <Link
      href={`/team/${person.id}`}
      className={`bpp-near bpp-near-${dir === "Next" ? "next" : "prev"}`}
      rel={dir === "Next" ? "next" : "prev"}
    >
      <Portrait person={person} sizes="48px" className="bpp-near-face" />
      <span className="bpp-near-text">
        <span className="bpp-near-dir">{dir}</span>
        <span className="bpp-near-name">{person.name}</span>
        <span className="bpp-near-role">{person.role}</span>
      </span>
    </Link>
  );
}

export function Profile({ person }: { person: Specialist }) {
  const index = specialists.findIndex((s) => s.id === person.id);
  const previous = specialists[(index - 1 + specialists.length) % specialists.length];
  const next = specialists[(index + 1) % specialists.length];
  const entries = contributionsOf(person);

  return (
    <div className={`bp-page bpp bpp-profile bpp-accent-${accentOf(person)}`}>
      <Intro person={person} projects={entries.length} />
      <Expertise person={person} />
      <Work person={person} entries={entries} />
      <div className="bp-under-white">
        <div className="bpp-after-work bp-sheet">
        <Approach person={person} />
        <Reviews person={person} />
        <Contact person={person} />
        <nav className="bp-shell bpp-nearby" aria-label="More people">
          <Neighbour person={previous} dir="Previous" />
          <Link href="/team" className="bpp-nearby-all">
            All {specialists.length} people
          </Link>
          <Neighbour person={next} dir="Next" />
        </nav>
        </div>
      </div>
    </div>
  );
}
