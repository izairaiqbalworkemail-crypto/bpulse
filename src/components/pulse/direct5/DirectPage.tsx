import Link from "next/link";
import { bookingUrl } from "@/content/booking";
import { getDirectScript } from "@/content/direct-scripts";
import { getProject } from "@/content/projects";
import { directSeo } from "@/content/seo-copy";
import { affiliationOf, introductionFor, specialists } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { Portrait, portraitSource } from "../Portrait";
import { ProjectCover } from "../Poster";
import { guideFor } from "../people/guide";
import { directory, discipline } from "../people/portfolio";
import { buildTeamMap, tieLabel } from "../team4/data";
import { STUDY_LINE } from "../work2/bits";
import { Desk, WriteBar } from "./Desk";
import s from "./direct5.module.css";

/* Initials for people without a published photograph sit on brand colour. */
const TONES = ["coral", "mint", "mist", "graphite"];

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className={s.arrow}>
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

/**
 * /direct/[slug]: one person, and the form that writes to the studio about
 * their field. Everything about the person is read from their public record
 * as written; the form itself is Desk.tsx.
 */
export function DirectPage({ person }: { person: Specialist }) {
  const first = person.name.split(" ")[0] ?? person.name;
  const plain = directory.filter((p) => !portraitSource(p)).map((p) => p.id);
  const tone = portraitSource(person) ? undefined : TONES[plain.indexOf(person.id) % TONES.length];
  const map = buildTeamMap();
  const record = map.people.find((p) => p.id === person.id);
  const work = (record?.work ?? []).slice(0, 3);
  const prompt = getDirectScript(person.id).fields[0]?.name === "product" ? guideFor(person).topic : undefined;
  const book = bookingUrl ? (
    <a href={bookingUrl} className={s.go} target="_blank" rel="noopener noreferrer">
      Book a call <Arrow />
    </a>
  ) : (
    <Link href="/contact?way=call" className={s.go}>
      Book a call <Arrow />
    </Link>
  );

  return (
    <div className={`bp-page ${s.page}`}>
      {/* 1 ── The person and the form ── */}
      <section className={s.hero}>
        <div className={`${s.wrap} ${s.heroIn}`}>
          <div className={s.who}>
            <p className={s.eyebrow}>
              <span>{affiliationOf(person)}</span>
              {discipline(person)}
            </p>
            <h1 className={s.h1}>{directSeo(person).h1}</h1>
          </div>

          <div className={s.figure}>
            <span className={s.portrait} data-tone={tone}>
              <Portrait person={person} sizes="(max-width: 899px) 30vw, 560px" />
            </span>
            <p className={s.bring}>
              <b>What to bring {first}</b>
              {person.writeAbout}
            </p>
          </div>

          <div className={s.deskCol}>
            <Desk
              specialistId={person.id}
              pageSource={`direct/${person.id}`}
              prompt={prompt}
            />
            <p className={s.next}>
              <b>A person reads it. You hear back within one business day.</b>{" "}
              {introductionFor(person)}
            </p>
            {person.email ? (
              <p className={s.address}>
                Prefer your own inbox? Write to{" "}
                <a href={`mailto:${person.email}`}>{person.email}</a>.
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* 2 ── A reason to write ── */}
      <section className={s.why} aria-labelledby="d5-why">
        <div className={`${s.wrap} ${s.whyIn}`}>
          <div className={s.whySay}>
            <h2 id="d5-why" className={s.h2}>
              What {first} works on
            </h2>
            <ul className={s.strengths}>
              {person.focus.slice(0, 3).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Link href={"/team/" + person.id} className={s.profile}>
              See {first}’s full profile <Arrow />
            </Link>
          </div>
          {work.length ? (
            <div className={s.workCol}>
              <ul className={s.work} data-count={work.length}>
                {work.map((item) => {
                  const project = getProject(item.id);
                  return (
                    <li key={item.id}>
                      <Link href={"/work/" + item.id}>
                        <span className={s.cover}>
                          <ProjectCover project={project} />
                        </span>
                        <b>{project.name}</b>
                        <span className={s.tie} data-tie={item.tie}>
                          {tieLabel[item.tie]}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {work.some((item) => item.tie === "study") ? (
                <p className={s.note}>{STUDY_LINE}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {/* 3 ── Another way in ── */}
      <section className={s.close} aria-labelledby="d5-close">
        <div className={`${s.wrap} ${s.closeIn}`}>
          <h2 id="d5-close">Not sure who to ask?</h2>
          <div className={s.closeGo}>
            {book}
            <Link href="/direct" className={s.quiet}>
              All {specialists.length} specialists <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <WriteBar label="Write your brief" />
    </div>
  );
}
