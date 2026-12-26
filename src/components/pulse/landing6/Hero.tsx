import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { getProject, projectStatusLabel } from "@/content/projects";
import { getSpecialist, specialists } from "@/content/specialists";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import { projectArtwork } from "../projectArtwork";
import type { HeroFact, HeroOffer, Plan } from "./data";
import { heroCopy } from "./data";
import h from "./Hero.module.css";
import s from "./shell.module.css";
import { Split } from "./Split";

type Side = "sketch" | "shipped";
type SceneProps = { offer: HeroOffer; facts: HeroFact[]; plans: Plan[] };

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);
const step = (n: number) => ({ "--n": n }) as CSSProperties;

/* The studio's editorial photographs, each belonging to one engineering study. */
const WALL = [
  { id: "deepidv", slot: "a", sizes: "(max-width: 899px) 78vw, 46vw", focus: "40% 50%" },
  { id: "dubizzle-motors", slot: "b", sizes: "(max-width: 899px) 48vw, 24vw", focus: "60% 50%" },
  { id: "olx-mall", slot: "c", sizes: "(max-width: 899px) 34vw, 16vw", focus: "50% 50%" },
  { id: "sully", slot: "d", sizes: "(max-width: 899px) 40vw, 18vw", focus: "60% 60%" },
] as const;
const FACES = specialists.filter((person) => person.photo).slice(0, 4);

function Cover({ id }: { id: string }) {
  const project = getProject(id);
  const art = projectArtwork(project);
  return art.editorial && art.src ? (
    <Image src={art.src} alt="" fill sizes="160px" style={{ objectFit: "cover" }} />
  ) : (
    <ProjectCover project={project} />
  );
}

/** One starting plan: what you get, for how much, when, from whom, and work like it. */
function PlanCard({ plan, index, side }: { plan: Plan; index: number; side: Side }) {
  const count = plan.steps.length;
  const sketch = side === "sketch";
  const Name = sketch ? "p" : "h2";
  return (
    <article className={h.plan} data-i={index} aria-label={sketch ? undefined : `Starting plan: ${plan.label}`}>
      <div className={h.what}>
        <div className={h.whatText}>
          <p className={h.label}>Recommended first step</p>
          <Name className={h.name}>
            <Link href={plan.href} tabIndex={sketch ? -1 : undefined}>
              {plan.engagement}
            </Link>
          </Name>
          <p className={h.receive}>{plan.receive}</p>
        </div>
        <div className={h.cost} data-long={plan.price.length > 9 ? "" : undefined}>
          {plan.was ? (
            <s>
              <span className={h.sr}>Published price </span>
              {plan.was}
            </s>
          ) : null}
          <b>{plan.price}</b>
        </div>
        <p className={h.tags}>
          <span className={h.tag}>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <circle cx="6" cy="6" r="4.5" />
              <path d="M6 3.5V6l1.8 1.2" />
            </svg>
            {plan.meter}
          </span>
          {plan.offer ? <span className={`${h.tag} ${h.tagCoral}`}>{plan.offer}</span> : null}
          <span className={h.credit}>{plan.credit}</span>
        </p>
      </div>

      <div className={h.when}>
        <p className={h.label}>When</p>
        <ol className={h.path} style={{ "--before": count } as CSSProperties}>
          {plan.steps.map((item, i) => (
            <li key={item.what} className={h.stop} style={step(i)}>
              <span className={h.mark} aria-hidden="true">
                <i className={h.dot} />
                <i className={h.wire} />
              </span>
              <span className={h.stopWhen}>{item.when}</span>
              <span className={h.stopWhat}>{item.what}</span>
            </li>
          ))}
          <li className={`${h.stop} ${h.span}`} style={step(count)}>
            <span className={h.mark} aria-hidden="true">
              <i className={h.dot} />
              <i className={h.wire} />
            </span>
            <span className={h.units} data-open={plan.span.open ? "" : undefined} aria-hidden="true">
              {Array.from({ length: plan.span.units }, (_, i) => (
                <i key={i} style={{ "--u": i } as CSSProperties} />
              ))}
            </span>
            <span className={h.stopWhen}>{plan.span.when}</span>
            <span className={h.stopWhat}>{plan.span.what}</span>
          </li>
          <li className={`${h.stop} ${h.end}`} style={step(count + 1)}>
            <span className={h.mark} aria-hidden="true">
              <svg className={h.done} viewBox="0 0 16 16">
                <circle cx="8" cy="8" r="8" />
                <path d="M4.6 8.3l2.2 2.2 4.6-4.9" pathLength={1} />
              </svg>
            </span>
            <span className={h.stopWhen}>{plan.end.when}</span>
            <span className={h.stopWhat}>{plan.end.what}</span>
          </li>
        </ol>
      </div>

      <div className={h.who}>
        <p className={h.label}>Who · relevant to this work</p>
        <ul className={h.people}>
          {plan.people.map((person) => (
            <li key={person.id}>
              <Link href={person.href} tabIndex={sketch ? -1 : undefined}>
                {sketch ? <span className={`${h.face} ${h.ph}`} /> : <Portrait person={getSpecialist(person.id)} sizes="96px" className={h.face} />}
                <span>
                  <b>{person.name}</b>
                  <small>{person.role}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className={h.proof}>
        <p className={h.label}>Work like it</p>
        <Link href={plan.project.href} className={h.study} tabIndex={sketch ? -1 : undefined}>
          <span className={`${h.cover} ${sketch ? h.ph : ""}`}>{sketch ? null : <Cover id={plan.project.id} />}</span>
          <span className={h.studyText}>
            <small>{plan.project.status}</small>
            <b>{plan.project.name}</b>
            <span>{plan.project.line}</span>
          </span>
        </Link>
      </div>
    </article>
  );
}

/**
 * The whole hero composition, rendered once per state. Both renders share one
 * stylesheet and one geometry, so the handle wipes between a drawing and the
 * finished thing with every edge registered. The sketch render carries no
 * images and no form controls: its chips are labels for the real radios.
 */
function Scene({ side, offer, facts, plans }: SceneProps & { side: Side }) {
  const { headline, sentence, question, hint, primary, secondary, reassurance, planNote } = heroCopy;
  const sketch = side === "sketch";
  const Title = sketch ? "p" : "h1";
  const off = sketch ? -1 : undefined;
  return (
    <div className={`${h.scene} ${sketch ? s.paper : ""}`} data-side={side}>
      {sketch ? null : <span className={h.light} aria-hidden="true" />}

      <div className={h.beat}>
        <div className={`${s.wrap} ${h.copy}`}>
          {offer ? (
            <Link href={offer.href} className={h.offer} tabIndex={off}>
              <i aria-hidden="true" />
              <span>
                <b>{offer.text}</b> <span>{offer.until}</span>
              </span>
              <Arrow />
            </Link>
          ) : (
            <p className={h.kicker}>Product engineering studio · Lahore</p>
          )}
          <Title id={sketch ? undefined : "hero-title"} className={h.title}>
            {headline.map((line) => (
              <span key={line} className={h.line}>
                <span>{line}</span>{" "}
              </span>
            ))}
          </Title>
          <p className={h.sentence}>{sentence}</p>
          <div className={h.actions}>
            <Link href={primary.href} className={`${s.btn} ${h.primary}`} tabIndex={off}>
              {primary.label}
              <Arrow />
            </Link>
            {secondary.external ? (
              <a href={secondary.href} className={`${s.btn} ${h.secondary}`} target="_blank" rel="noreferrer" tabIndex={off}>
                {secondary.label}
              </a>
            ) : (
              <Link href={secondary.href} className={`${s.btn} ${h.secondary}`} tabIndex={off}>
                {secondary.label}
              </Link>
            )}
          </div>
          <p className={h.reassure}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 1.8l5 1.9v3.9c0 3-2 5.400-5 6.600-3-1.200-5-3.600-5-6.600V3.700zM5.700 8.100l1.700 1.700 3-3.300" />
            </svg>
            {reassurance}
          </p>
        </div>

        <div className={h.wall}>
          {WALL.map((item, i) => {
            const project = getProject(item.id);
            const art = projectArtwork(project);
            return (
              <Link key={item.id} href={`/work/${project.id}`} className={h.tile} data-slot={item.slot} tabIndex={off} style={step(i)}>
                <span className={`${h.photo} ${sketch ? h.ph : ""}`}>
                  {!sketch && art.src ? (
                    <Image src={art.src} alt="" fill sizes={item.sizes} preload={i === 0} loading="eager" style={{ objectPosition: item.focus }} />
                  ) : null}
                </span>
                <span className={h.cap}>
                  <small>{sketch ? `Image 0${i + 1} · 3:2` : projectStatusLabel[project.status]}</small>
                  <b>{project.name}</b>
                </span>
              </Link>
            );
          })}
          <Link href={facts[0].href} className={h.team} tabIndex={off} style={step(4)}>
            <span className={h.faces}>
              {FACES.map((person) =>
                sketch ? <span key={person.id} className={`${h.mug} ${h.ph}`} /> : <Portrait key={person.id} person={person} sizes="72px" className={h.mug} />,
              )}
            </span>
            <span className={h.teamText}>
              <b>{facts[0].value}</b> {facts[0].label}
            </span>
          </Link>
        </div>

        {sketch ? (
          <>
            <span className={`${h.note} ${h.noteA}`}>Sketch 01 · not to scale</span>
            <span className={`${h.note} ${h.noteB}`}>photography goes here</span>
            <span className={`${h.note} ${h.noteC}`}>the visitor picks one ↓</span>
          </>
        ) : null}
      </div>

      <div className={`${s.wrap} ${h.plannerWrap}`}>
        <div className={h.planner}>
          {sketch ? (
            <div className={h.picker}>
              <p className={h.legend}>
                <span>{question}</span>
                <small>{hint}</small>
              </p>
              <div className={h.chips}>
                {plans.map((plan, i) => (
                  <label key={plan.id} className={h.chip} data-i={i} htmlFor={`l6-start-${i}`} style={step(i)}>
                    <span>{plan.label}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <fieldset className={h.picker}>
              <legend className={h.legend}>
                <span>{question}</span>
                <small aria-hidden="true">
                  {hint}
                  <svg viewBox="0 0 16 16">
                    <path d="M8 3v9M4.500 8.500L8 12l3.500-3.500" />
                  </svg>
                </small>
              </legend>
              <div className={h.chips}>
                {plans.map((plan, i) => (
                  <label key={plan.id} className={h.chip} data-i={i} style={step(i)}>
                    <input type="radio" id={`l6-start-${i}`} name="starting-point" value={plan.id} data-i={i} defaultChecked={i === 0} />
                    <span>{plan.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className={h.board}>
            <div className={h.panel}>
              <header className={h.panelHead}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 2.500h10v11H3zM5.500 6h5M5.500 8.500h5M5.500 11h2.500" />
                </svg>
                <strong>Your starting plan</strong>
                <span>Typical · not a quote</span>
              </header>
              <div className={h.plans} aria-live={sketch ? undefined : "polite"}>
                {plans.map((plan, i) => (
                  <PlanCard key={plan.id} plan={plan} index={i} side={side} />
                ))}
              </div>
              <footer className={h.panelFoot}>
                <span>{planNote}</span>
                <Link href="/pricing" tabIndex={off}>
                  All prices <Arrow />
                </Link>
              </footer>
            </div>

            <ul className={h.facts}>
              {facts.map((fact) => (
                <li key={fact.label}>
                  <Link href={fact.href} tabIndex={off}>
                    <b>{fact.value}</b>
                    <span>{fact.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Episode 1. One stage in two states, split by a handle the visitor drags:
 * the idea as a blueprint on the left, the same composition shipped on the
 * right. The promise, the actions, the picker and its plan sit in both.
 */
export function Hero(props: SceneProps) {
  return (
    <section className={h.hero} aria-labelledby="hero-title">
      <Split idea={<Scene side="sketch" {...props} />} shipped={<Scene side="shipped" {...props} />} />
    </section>
  );
}
