import Link from "next/link";
import type { ReactNode } from "react";
import { bookingUrl } from "@/content/booking";
import { getProject } from "@/content/projects";
import { Portrait, portraitSource } from "../Portrait";
import { ProjectCover } from "../Poster";
import { directory } from "../people/portfolio";
import { STUDY_LINE } from "../work2/bits";
import { buildTeamMap } from "./data";
import { Bar, Finder } from "./Finder";
import { BookLink } from "./url";
import s from "./people.module.css";

/* Initials for people without a published photograph sit on brand colour. */
const TONES = ["coral", "mint", "mist", "graphite"];
const FIRST = 4;

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className={s.arrow}>
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

/**
 * /team and /direct share one page: a question, the people who answer it,
 * everyone as an equal grid, and one call to book. On /direct every person
 * links to their enquiry page instead of their profile.
 */
export function PeoplePage({
  search,
  variant = "team",
}: {
  search: string;
  variant?: "team" | "direct";
}) {
  const data = buildTeamMap();
  const ids = data.people.map((p) => p.id);
  const direct = variant === "direct";

  const plain = directory.filter((p) => !portraitSource(p)).map((p) => p.id);
  const faces: Record<string, ReactNode> = Object.fromEntries(
    directory.map((person) => [
      person.id,
      <span
        key={person.id}
        className={s.face}
        data-tone={portraitSource(person) ? undefined : TONES[plain.indexOf(person.id) % TONES.length]}
      >
        <Portrait person={person} sizes="(max-width: 700px) 46vw, 340px" />
      </span>,
    ]),
  );
  const covers: Record<string, ReactNode> = Object.fromEntries(
    data.projects.map((p) => [p.id, <ProjectCover key={p.id} project={getProject(p.id)} />]),
  );

  const book = (className: string, label: ReactNode = "Book a call") =>
    direct ? (
      bookingUrl ? (
        <a href={bookingUrl} className={className} target="_blank" rel="noopener noreferrer">
          {label} <Arrow />
        </a>
      ) : (
        <Link href="/contact?way=call" className={className}>
          {label} <Arrow />
        </Link>
      )
    ) : (
      <BookLink people={ids} initial={search} className={className}>
        {label} <Arrow />
      </BookLink>
    );

  const tile = (person: (typeof data.people)[number]) => (
    <li key={person.id} className={s.tile}>
      <Link href={(direct ? "/direct/" : "/team/") + person.id}>
        <span className={s.tileFace} data-person={person.id}>
          {faces[person.id]}
        </span>
        <b>{person.name}</b>
        <span>{person.role}</span>
      </Link>
    </li>
  );

  return (
    <div className={`bp-page ${s.page}`}>
      {/* 1 ── The question and its answer ── */}
      <section className={s.hero} id="map">
        <div className={s.wrap}>
          <h1 className={s.h1}>
            {direct ? (
              <>
                Who is your <em>brief for?</em>
              </>
            ) : (
              <>
                Who would build <em>your product?</em>
              </>
            )}
          </h1>
          <Finder
            data={data}
            faces={faces}
            covers={covers}
            initial={search}
            studyLine={STUDY_LINE}
            variant={variant}
            ask={
              <>
                <b>Not sure who fits?</b>
                {book(s.inviteGo)}
              </>
            }
          />
        </div>
      </section>

      {/* 2 ── Everyone ── */}
      <section className={s.everyone} aria-labelledby="p5-all">
        <div className={s.wrap}>
          <h2 id="p5-all" className={s.h2}>
            {direct ? "Or choose a person." : "Or meet everyone."}
          </h2>
          <ul className={s.tiles}>{data.people.slice(0, FIRST).map(tile)}</ul>
          {data.people.length > FIRST ? (
            <details className={s.rest}>
              <summary>
                <span>Show all {data.people.length}</span>
              </summary>
              <ul className={s.tiles}>{data.people.slice(FIRST).map(tile)}</ul>
            </details>
          ) : null}
        </div>
      </section>

      {/* 3 ── Close ── */}
      <section className={s.close} aria-labelledby="p5-close">
        <div className={`${s.wrap} ${s.closeIn}`}>
          <h2 id="p5-close">{direct ? "Not sure who to ask?" : "Tell us what you are building."}</h2>
          <div className={s.closeGo}>
            {book(s.go)}
            <Link href={direct ? "/team" : "/direct"} className={s.quiet}>
              {direct ? "Browse profiles" : "Write to one person"} <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <Bar>{book(s.barGo)}</Bar>
    </div>
  );
}
