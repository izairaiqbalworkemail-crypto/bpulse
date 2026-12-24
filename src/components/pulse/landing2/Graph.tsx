"use client";

import { Explorer } from "../Explorer";
import type { StartEnquiry } from "../useHomePath";
import tuned from "../Capabilities.module.css";
import { MoreLink, Reveal } from "./bits";
import shared from "./landing.module.css";
import s from "./Graph.module.css";

/** The existing capabilities graph, given a band of its own and almost no words. */
export function Graph({
  need,
  onNeed,
  onStart,
}: {
  need: string;
  onNeed: (id: string) => void;
  onStart: StartEnquiry;
}) {
  return (
    <section id="capabilities" className={`${shared.section} ${s.band}`} aria-labelledby="l2-graph-title">
      <svg className={s.orbit} viewBox="0 0 600 600" aria-hidden>
        <circle cx="300" cy="300" r="299" />
        <circle cx="300" cy="300" r="214" />
        <circle cx="300" cy="300" r="129" />
      </svg>
      <div className={shared.shell}>
        <Reveal as="header" className={`${shared.head} ${s.head}`}>
          <h2 id="l2-graph-title" className={shared.h2}>
            What do you need <em>built?</em>
          </h2>
          <div className={s.aside}>
            <p className={shared.lede}>Pick a need to see the people and the work behind it.</p>
            <MoreLink href="/missions">All capabilities</MoreLink>
          </div>
        </Reveal>
        <Reveal kind="scale" className={`${tuned.network} ${s.board}`}>
          <Explorer initialNeed={need} onNeedChange={onNeed} onStart={onStart} />
        </Reveal>
      </div>
    </section>
  );
}
