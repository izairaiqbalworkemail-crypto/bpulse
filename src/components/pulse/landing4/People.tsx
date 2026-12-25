import type { CSSProperties } from "react";
import Link from "next/link";
import type { Specialist } from "@/content/types";
import { Portrait } from "../Portrait";
import { Arrow, Rv } from "./bits";
import l from "./l4.module.css";
import s from "./People.module.css";

/** One wall of real portraits. Each opens that engineer's public profile. */
export function People({ people }: { people: Specialist[] }) {
  return (
    <section id="people" className={`${l.sec} ${s.people}`} aria-labelledby="l4-people-title">
      <div className={l.shell}>
        <Rv className={l.head}>
          <h2 id="l4-people-title" className={l.h2}>
            Engineers with <em>names.</em>
          </h2>
          <div className={s.side}>
            <p className={l.lede}>You work directly with the people who build it.</p>
            <Link href="/team" className={l.more}>
              Meet the team <Arrow />
            </Link>
          </div>
        </Rv>
      </div>
      <Rv className={s.wall}>
        {people.map((person, i) => (
          <Link key={person.id} href={"/team/" + person.id} className={s.card} style={{ "--i": i } as CSSProperties}>
            <Portrait person={person} sizes="(max-width: 899px) 44vw, 16vw" className={s.face} />
            <b>{person.name.split(" ")[0]}</b>
          </Link>
        ))}
      </Rv>
    </section>
  );
}
