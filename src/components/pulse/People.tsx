import Link from "next/link";
import { useState, useRef } from "react";
import { brand } from "@/config/brand";
import { affiliationOf, introductionFor } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { directory, discipline, portfolioFor } from "./people/portfolio";
import { Portrait } from "./Portrait";
import { ProfileReach } from "./people/ProfileReach";
import type { NextStep } from "./homePaths";
import type { StartEnquiry } from "./useHomePath";
import s from "./Landing.module.css";

const profiles = directory.map((person) => {
  const portfolio = portfolioFor(person);
  const search = [
    person.name,
    discipline(person),
    ...person.stack,
    ...person.focus,
    ...portfolio.map((item) => item.project.name),
  ]
    .join(" ")
    .toLowerCase();
  return { person, search, portfolio };
});

function Share({ person }: { person: Specialist }) {
  const [result, setResult] = useState<"idle" | "copied" | "link">("idle");
  const url = brand.url + "/team/" + person.id;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult("link");
    }
  }
  return (
    <div className={s.share} aria-live="polite">
      <button type="button" onClick={copy}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden
        >
          <path d="M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2" />
        </svg>
        {result === "copied" ? "Link copied" : "Copy profile link"}
      </button>
      {result === "link" && (
        <input
          aria-label="Profile link"
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
}

export function People({
  path,
  onStart,
}: {
  path: NextStep;
  onStart: StartEnquiry;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const matches = (id: string) => path.need.people.includes(id);
  const results = profiles
    .filter(({ search }) =>
      query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((word) => search.includes(word))
    )
    .sort(
      (a, b) => Number(matches(b.person.id)) - Number(matches(a.person.id))
    );
  const current = results.find((p) => p.person.id === selected) ?? results[0];
  const person = current?.person;
  function cycle(step: number) {
    const index =
      (results.indexOf(current) + step + results.length) % results.length;
    setSelected(results[index].person.id);
    list.current?.children[index]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }
  function search(value: string) {
    setSelected("");
    setQuery(value);
  }
  return (
    <section id="people" aria-labelledby="bp-people-title" className={s.section}>
      <div className="bp-shell">
        <header className={s.heading}>
          <div className={s.sectionIntro}>
            <h2 className={s.title} id="bp-people-title">
              Meet the people<span>.</span>
            </h2>
            <p>Find a specialist by name, skill or project and explore their work.</p>
          </div>
          <Link className={s.textLink} href="/team">
            All {directory.length} profiles <span aria-hidden>↗</span>
          </Link>
        </header>
        <div className={s.directory}>
          <div>
            <label className={s.search}>
              <svg
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden
              >
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6" />
              </svg>
              <input
                type="search"
                placeholder="Search by skill, name or project"
                value={query}
                onChange={(e) => search(e.target.value)}
                aria-label="Search by skill, name or project"
              />
            </label>
            <div className={s.count}>
              <span>{query ? "Search results" : "Closest matches first"}</span>
              <div className={s.browse}>
                <button
                  type="button"
                  disabled={results.length < 2}
                  aria-label="Previous profile"
                  onClick={() => cycle(-1)}
                >
                  ←
                </button>
                <span>
                  {results.indexOf(current) + 1} / {results.length}
                </span>
                <button
                  type="button"
                  disabled={results.length < 2}
                  aria-label="Next profile"
                  onClick={() => cycle(1)}
                >
                  →
                </button>
              </div>
            </div>
            <ul
              ref={list}
              key={query}
              className={s.roster}
              aria-label="Choose a professional"
            >
              {results.map(({ person: p }) => (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-controls="bp-person"
                    aria-pressed={p === person}
                    onClick={() => setSelected(p.id)}
                  >
                    <Portrait person={p} sizes="40px" className={s.avatar} />
                    <span>
                      <b>{p.name}</b>
                      <small>{discipline(p)}</small>
                    </span>
                    <span aria-hidden>→</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div id="bp-person" className={s.panel} aria-live="polite">
            {person ? (
              <article key={person.id} className={s.profile}>
                <div className={s.profileTop}>
                  <p className={s.eyebrow}>{affiliationOf(person)}</p>
                  <Share person={person} />
                </div>
                <h3>
                  <Link href={"/team/" + person.id}>{person.name}</Link>
                </h3>
                <p className={s.role}>{discipline(person)}</p>
                <ProfileReach id={person.id} />
                <p className={s.bio}>{person.bio}</p>
                <ul className={s.skills} aria-label="Expertise">
                  {person.focus.slice(0, 4).map((label) => (
                    <li key={label}>{label}</li>
                  ))}
                </ul>
                <div className={s.evidence}>
                  {current.portfolio.map(({ project, credit }) => (
                    <Link key={project.id} href={"/work/" + project.lotSlug}>
                      <span>
                        {project.name} <span aria-hidden>↗</span>
                      </span>
                      <small className={credit ? s.credit : undefined}>
                        {credit
                          ? "Verified contribution · " + credit
                          : "Related study"}
                      </small>
                    </Link>
                  ))}
                </div>
                <p className={s.terms}>{introductionFor(person)}</p>
                <div className={s.actions}>
                  <Link
                    className={s.textLink}
                    href={"/team/" + person.id}
                  >
                    View portfolio <span aria-hidden>↗</span>
                  </Link>
                  <button
                    className="bp-btn bp-btn-pulse"
                    type="button"
                    onClick={() => onStart({ person: person.id })}
                  >
                    {person.id === "fizza"
                      ? "Request an introduction"
                      : "Ask about " + person.name.split(" ")[0]}{" "}
                    <span aria-hidden>→</span>
                  </button>
                </div>
              </article>
            ) : (
              <div className={s.empty}>
                <h3>No matching profiles</h3>
                <p>Try a skill like React or a project like Relay.</p>
                <button
                  type="button"
                  onClick={() => search("")}
                  className={s.textLink}
                >
                  Show everyone
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
