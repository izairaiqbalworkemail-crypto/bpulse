import Link from "next/link";
import type { ReactNode } from "react";
import { ladder, ladderPrices, money } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice, offerText } from "@/content/launch-offer";
import { projectStatusLabel } from "@/content/projects";
import { BrandMark } from "@/components/BrandMark";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import {
  CALL_HREF,
  CALL_LABEL,
  REVIEW_HREF,
  REVIEW_LABEL,
  fields,
  plural,
  travellingList as travelling,
  type Field,
} from "./data";
import { Reveal, Steps } from "./Explorer";
import { Arrow, FieldIcon } from "./icons";
import s from "./i5.module.css";

const external = (href: string) => href.startsWith("http");

/** The two actions, worded the same wherever they appear. */
export function Actions() {
  return (
    <div className={s.actions}>
      <Link href={REVIEW_HREF} className="bp-btn bp-btn-pulse">
        {REVIEW_LABEL}
        <Arrow className={s.btnArrow} />
      </Link>
      {external(CALL_HREF) ? (
        <a href={CALL_HREF} className="bp-btn bp-btn-quiet" rel="noopener">
          {CALL_LABEL}
        </a>
      ) : (
        <Link href={CALL_HREF} className="bp-btn bp-btn-quiet">
          {CALL_LABEL}
        </Link>
      )}
    </div>
  );
}

/** One field: the situation, problem → answer → evidence, and who and what is involved. */
export function FieldPanel({ field }: { field: Field }) {
  return (
    <article className={s.field}>
      <header className={s.fieldHead}>
        <span className={s.fieldMark} aria-hidden="true">
          <FieldIcon id={field.id} />
        </span>
        <div>
          <h3>{field.name}</h3>
          <p>{field.situation}</p>
        </div>
        <Link href={field.href} className={s.more}>
          Full {field.short.toLowerCase()} page
          <Arrow />
        </Link>
      </header>

      <div className={s.ledger}>
        <div className={s.ledgerHead} aria-hidden="true">
          <span>The hard problem</span>
          <span>The engineering answer</span>
          <span>Evidence</span>
        </div>
        <ol>
          {field.cases.map((item) => (
            <li key={item.problem} className={s.case}>
              <h4>{item.problem}</h4>
              <p className={s.answer}>
                <Arrow />
                <span>{item.answer}</span>
              </p>
              <Link href={`/work/${item.project.id}`} className={s.proof}>
                <span className={s.thumb} aria-hidden="true">
                  <ProjectCover project={item.project} />
                </span>
                <span className={s.proofText}>
                  <b>{item.project.name}</b>
                  <span
                    className={s.kind}
                    data-study={item.project.status === "study" || undefined}
                  >
                    {projectStatusLabel[item.project.status]}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <footer className={s.fieldFoot}>
        <div>
          <h4>Capabilities involved</h4>
          <ul className={s.chips}>
            {field.capabilities.map((c) => (
              <li key={c.id}>
                <Link href={c.href}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Typical stack</h4>
          <ul className={s.chips}>
            {field.stack.map((t) => (
              <li key={t.name}>
                <Link href={t.href!}>
                  <BrandMark name={t.name} size={18} />
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Relevant specialists, by discipline</h4>
          <ul className={s.people}>
            {field.people.map((person) => (
              <li key={person.id}>
                <Link href={`/team/${person.id}`} title={person.role}>
                  <Portrait person={person} sizes="40px" className={s.face} />
                  <span>{person.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </article>
  );
}

/** Cross-field problems: the question, where it appears, and the page that answers it. */
export function Travel() {
  const visible = 4;
  return (
    <section className={`${s.band} ${s.cloud}`} aria-labelledby="travel-title" id="problems">
      <div className={s.shell}>
        <header className={s.head}>
          <h2 id="travel-title">Problems that travel</h2>
          <p>Field not listed? Start from the problem.</p>
        </header>
        <Reveal label={`Show all ${travelling.length} problems`}>
          <div className={s.matrix}>
            <div className={s.matrixHead} aria-hidden="true">
              <span>The question</span>
              <span className={s.cells}>
                {fields.map((f) => (
                  <span key={f.id}>{f.short}</span>
                ))}
              </span>
              <span>Answered by</span>
            </div>
            <ul>
              {travelling.map((p, i) => (
                <li key={p.id} className={s.row} data-extra={i >= visible ? "" : undefined}>
                  <h3>{p.question}</h3>
                  <span className={s.cells}>
                    {fields.map((f) => (
                      <span
                        key={f.id}
                        className={s.cell}
                        data-in={p.inField[f.id] ? "" : undefined}
                        title={
                          p.inField[f.id]
                            ? `${f.short}: ${plural(p.inField[f.id], "project record")}`
                            : undefined
                        }
                      >
                        <FieldIcon id={f.id} />
                      </span>
                    ))}
                    <span className={s.srOnly}>
                      Appears in{" "}
                      {fields
                        .filter((f) => p.inField[f.id])
                        .map((f) => f.short)
                        .join(", ")}
                      .
                    </span>
                  </span>
                  <Link href={p.href} className={s.rowLink}>
                    {p.name}
                    <Arrow />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const startIds = ["read", "session", "slice"] as const;
const startTitle: Record<(typeof startIds)[number], string> = {
  read: "Free project review",
  session: "Written scope",
  slice: "Fixed-price first build",
};

function Price({ value, now }: { value: string; now: Date }): ReactNode {
  const offer = offerText(value, now);
  return offer ? (
    <>
      <s>{value}</s> <b>{offer}</b>
    </>
  ) : (
    <b>{value}</b>
  );
}

/** How work in a specialist field starts: three steps, prices from the ladder. */
export function Start({ now }: { now: Date }) {
  const offer = activeOffer(now);
  const first = offerPrice("session", now);
  const rungs = startIds.map((id) => ladder.find((r) => r.id === id)!);
  return (
    <section className={`${s.band} ${s.white}`} aria-labelledby="start-title" id="start">
      <div className={`${s.shell} ${s.startGrid}`}>
        <header className={s.startText}>
          <h2 id="start-title">How work in a specialist field starts</h2>
          <p>In writing, before any contract.</p>
          <p className={s.from}>
            Paid work starts at{" "}
            {first ? (
              <>
                <s>{first.original}</s> <b>{first.offer}</b>
              </>
            ) : (
              <b>{money(ladderPrices.session)}</b>
            )}
            .
          </p>
          {offer ? (
            <p className={s.offer}>
              <i aria-hidden="true" />
              {offer.headline}, until {offerEndLabel(offer)}.
            </p>
          ) : null}
        </header>
        <Steps
          steps={rungs.map((rung) => ({
            id: rung.id,
            name: startTitle[rung.id as (typeof startIds)[number]],
            price: <Price value={rung.price} now={now} />,
            node: (
              <div className={s.stepBody}>
                <p className={s.stepMeter}>
                  {rung.name} · {rung.meter}
                </p>
                <p className={s.stepCopy}>{rung.body}</p>
                <Link href={rung.href} className={s.more}>
                  How {rung.name} works
                  <Arrow />
                </Link>
              </div>
            ),
          }))}
        />
      </div>
    </section>
  );
}

/** The honest close for a field the index does not list. */
export function NotHere() {
  return (
    <section className={`${s.band} ${s.tint}`} aria-labelledby="else-title">
      <div className={`${s.shell} ${s.else}`}>
        <div>
          <h2 id="else-title">If your field is not here</h2>
          <p>
            We will not claim a field we have no record in. Describe the product: the free
            review says what we can answer and what we cannot.
          </p>
        </div>
        <Actions />
      </div>
    </section>
  );
}
