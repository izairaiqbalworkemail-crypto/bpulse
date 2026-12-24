"use client";

import { useRef, type CSSProperties } from "react";
import Link from "next/link";
import { getSpecialist } from "@/content/specialists";
import { Portrait } from "../Portrait";
import { directory } from "../people/portfolio";
import { MoreLink, Reveal } from "./bits";
import { useScrollVars } from "./motion";
import shared from "./landing.module.css";
import s from "./People.module.css";

/** Four of the published profiles with photographs. Name and role only. */
const faces = ["moiz", "aneeb", "hamza", "madiha"].map(getSpecialist);

export function People() {
  const ref = useRef<HTMLUListElement>(null);
  useScrollVars(ref);
  return (
    <section id="people" className={`${shared.section} ${s.people}`} aria-labelledby="l2-people-title">
      <div className={`${shared.shell} ${s.layout}`}>
        <Reveal as="header" className={`${shared.head} ${s.head}`}>
          <h2 id="l2-people-title" className={shared.h2}>
            Meet the <em>people.</em>
          </h2>
          <p className={shared.lede}>
            {directory.length} public profiles. Open any one to read that person’s record.
          </p>
          <MoreLink href="/team">Meet the whole team</MoreLink>
        </Reveal>
        <ul ref={ref} className={s.collage}>
          {faces.map((person, i) => (
            <Reveal as="li" kind="scale" delay={i * 90} key={person.id} className={s.spot}>
              <Link href={"/team/" + person.id} className={s.face} data-n={i} style={{ "--n": i } as CSSProperties}>
                <span className={s.shape} aria-hidden />
                <span className={s.photo}>
                  <Portrait person={person} sizes="(max-width: 760px) 44vw, 300px" />
                </span>
                <span className={s.tag}>
                  <strong>{person.name}</strong>
                  <span>{person.role}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
