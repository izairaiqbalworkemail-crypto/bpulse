import type { ReactNode } from "react";
import { needs } from "@/content/capabilities";
import { stats } from "@/content/knowledge";
import { getProject } from "@/content/projects";
import { Portrait, portraitSource } from "../Portrait";
import { ProjectCover } from "../Poster";
import { directory } from "../people/portfolio";
import { STUDY_LINE } from "../work2/bits";
import { buildTeamMap } from "./data";
import { Bar, Forming, HeroWall, Tiles } from "./parts";
import { TeamMap } from "./TeamMap";
import { BookLink } from "./url";
import s from "./team4.module.css";

/* Initials for people without a published photograph sit on brand colour. */
const TONES = ["coral", "mint", "mist", "graphite"];

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className={s.arrow}>
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

export function TeamPage({ search }: { search: string }) {
  const data = buildTeamMap();
  const ids = data.people.map((p) => p.id);

  const plain = directory.filter((p) => !portraitSource(p)).map((p) => p.id);
  const faces: Record<string, ReactNode> = Object.fromEntries(
    directory.map((person) => [
      person.id,
      <span
        key={person.id}
        className={s.face}
        data-tone={portraitSource(person) ? undefined : TONES[plain.indexOf(person.id) % TONES.length]}
      >
        <Portrait person={person} sizes="(max-width: 700px) 46vw, 260px" />
        {portraitSource(person) ? null : <span className="bp-sr">{person.name}</span>}
      </span>,
    ]),
  );
  const covers: Record<string, ReactNode> = Object.fromEntries(
    data.projects.map((p) => [p.id, <ProjectCover key={p.id} project={getProject(p.id)} />]),
  );

  /* Four staggered columns: three, three, three and two. Everyone the same size. */
  const columns = [0, 3, 6, 9].map((start) => data.people.slice(start, start + 3));
  const book = (className: string, label: ReactNode = "Book a call") => (
    <BookLink people={ids} initial={search} className={className}>
      {label} <Arrow />
    </BookLink>
  );
  const needLenses = data.lenses.filter((l) => l.mode === "need");

  return (
    <div className={`bp-page ${s.page}`}>
      {/* 1 ── First screen ── */}
      <header className={s.hero}>
        <div className={`${s.wrap} ${s.heroIn}`}>
          <div className={s.heroSay}>
            <h1>
              Who would build <em>your product?</em>
            </h1>
            <p>
              {stats.people} specialists. Choose what you need and see who steps forward.
            </p>
            {book(s.go)}
          </div>
          <HeroWall columns={columns} faces={faces} />
        </div>
      </header>

      {/* 2 ── The team map ── */}
      <section className={s.mapSection} id="map" aria-labelledby="t4-map">
        <div className={s.wrap}>
          <h2 id="t4-map" className={s.h2}>
            Start with what you need.
          </h2>
          <TeamMap
            data={data}
            faces={faces}
            covers={covers}
            initial={search}
            studyLine={STUDY_LINE}
          />
        </div>
      </section>

      {/* 3 ── Everyone at a glance ── */}
      <section className={s.everyone} aria-labelledby="t4-all">
        <div className={s.wrap}>
          <h2 id="t4-all" className={s.h2}>
            Or meet everyone.
          </h2>
          <Tiles
            faces={faces}
            people={data.people.map(({ id, name, role, strengths }) => ({
              id,
              name,
              role,
              strengths,
            }))}
          >
            <li className={s.invite}>
              <span>The studio confirms who fits before any work begins.</span>
            </li>
          </Tiles>
        </div>
      </section>

      {/* 4 ── How a team forms ── */}
      <section className={s.forms} aria-labelledby="t4-forms">
        <div className={`${s.wrap} ${s.formsIn}`}>
          <div className={s.formsSay}>
            <h2 id="t4-forms" className={s.h2}>
              Scope first. Then the people.
            </h2>
            <p>The people who scope it ship it.</p>
          </div>
          <Forming
            faces={faces}
            names={Object.fromEntries(data.people.map((p) => [p.id, p.name]))}
            needs={needLenses.map((lens) => ({
              id: lens.id,
              label: lens.label,
              practice: needs.find((n) => n.id === lens.id)!.practice,
              people: lens.people,
            }))}
          />
        </div>
      </section>

      {/* 5 ── Close ── */}
      <section className={s.close} aria-labelledby="t4-close">
        <div className={`${s.wrap} ${s.closeIn}`}>
          <i className={s.closeCoral} aria-hidden="true" />
          <i className={s.closeMint} aria-hidden="true" />
          <h2 id="t4-close">Tell us what you are building.</h2>
          {book(`${s.go} ${s.goLight}`)}
        </div>
      </section>

      <noscript>
        <style>{`[data-t4-bar]{transform:none!important}`}</style>
      </noscript>
      <Bar>{book(s.barGo)}</Bar>
    </div>
  );
}
