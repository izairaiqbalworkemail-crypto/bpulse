import Link from "next/link";
import { MoreLink, Reveal } from "../landing2/bits";
import { Portrait, portraitSource } from "../Portrait";
import { directory } from "../people/portfolio";
import v from "./v3.module.css";
import s from "./Team.module.css";

/** Everyone on the public directory, photographs first. Name and role only. */
const wall = [...directory].sort(
  (a, b) => Number(Boolean(portraitSource(b))) - Number(Boolean(portraitSource(a))),
);
const lead = wall.findIndex((person) => person.id === "aneeb");
if (lead > 0) wall.unshift(...wall.splice(lead, 1));

export function Team() {
  return (
    <section id="people" className={`${v.sec} ${v.onInk}`} aria-labelledby="v3-people-title">
      <div className={v.shell}>
        <Reveal as="header" className={`${v.head} ${v.split}`}>
          <h2 id="v3-people-title" className={v.h2}>
            Senior engineers for AI, web and <em>mobile development.</em>
          </h2>
          <div>
            <p className={v.lede}>
              {directory.length} public profiles. Open any one to read that person’s record.
            </p>
            <MoreLink href="/team">Meet the whole team</MoreLink>
          </div>
        </Reveal>
        <ul className={s.wall}>
          {wall.map((person, index) => (
            <Reveal as="li" kind="scale" delay={(index % 6) * 60} key={person.id}>
              <Link href={"/team/" + person.id} className={s.tile}>
                <span className={s.photo}>
                  <Portrait person={person} sizes="(max-width: 760px) 46vw, (max-width: 1100px) 24vw, 210px" />
                </span>
                <strong>{person.name}</strong>
                <span className={s.role}>{person.role}</span>
              </Link>
            </Reveal>
          ))}
          <Reveal as="li" kind="scale" delay={300}>
            <Link href="/team" className={`${s.tile} ${s.allTile}`}>
              <span className={s.photo}>
                <span className={s.allInner}>
                  All {directory.length}
                  <br />
                  profiles
                  <svg viewBox="0 0 16 16" aria-hidden>
                    <path d="M4 12 12 4M5.5 4H12v6.5" />
                  </svg>
                </span>
              </span>
            </Link>
          </Reveal>
        </ul>
      </div>
    </section>
  );
}
