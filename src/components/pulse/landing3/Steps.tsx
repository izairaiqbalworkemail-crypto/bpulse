import type { CSSProperties } from "react";
import { ladder } from "@/content/ladder";
import { closeStages } from "@/content/process";
import { MoreLink, Reveal } from "../landing2/bits";
import { Ask } from "./Ask";
import v from "./v3.module.css";
import s from "./Steps.module.css";

const read = ladder[0];
const stage = (id: string) => closeStages.find((item) => item.id === id)!;

/** Four of the published stages, in the words of the process record. */
const steps = [
  { title: "Brief", mark: `${read.price} · ${read.meter.toLowerCase()}`, ...stage("read") },
  { title: "Written scope", mark: "Signed before any code", ...stage("scope") },
  { title: "Build", mark: "Weekly written updates", ...stage("build") },
  { title: "Handover", mark: "The code is yours", ...stage("handover") },
];

export function Steps() {
  return (
    <section id="how" className={v.sec} aria-labelledby="v3-how-title">
      <div className={v.shell}>
        <Reveal as="header" className={`${v.head} ${v.split}`}>
          <h2 id="v3-how-title" className={v.h2}>
            How an MVP build runs: four steps, <em>all in writing.</em>
          </h2>
          <div>
            <p className={v.lede}>You know the scope and the price before any code is written.</p>
            <MoreLink href="/how-it-works">How it works in detail</MoreLink>
          </div>
        </Reveal>

        <Reveal className={s.track}>
          <span className={s.rail} aria-hidden>
            <span />
          </span>
          <ol className={s.steps}>
            {steps.map((step, index) => (
              <li key={step.id} style={{ "--i": index } as CSSProperties}>
                <span className={s.dot} aria-hidden>
                  <b>{index + 1}</b>
                </span>
                <div className={s.card}>
                  <p className={s.mark}>{step.mark}</p>
                  <h3>{step.title}</h3>
                  <p className={s.happens}>{step.happens}</p>
                  <p className={s.receive}>
                    <b>You receive</b>
                    {step.receive}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>

        <Ask title="Step one is free." />
      </div>
    </section>
  );
}
