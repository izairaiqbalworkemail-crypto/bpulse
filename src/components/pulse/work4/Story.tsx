import type { ProjectEntry } from "@/content/projects";
import s from "./w4.module.css";

const STUDY_LINE =
  "An engineering study describes a pattern. It is not a client delivery, and it does not say bpulse worked for the company named.";

const STEPS = ["Problem", "Approach", "Result"] as const;
const SHOWN = 4;

/** The first sentence leads; the rest follows in a quieter voice. */
function splitLead(text: string) {
  const cut = text.indexOf(". ");
  return cut < 0 ? [text, ""] : [text.slice(0, cut + 1), text.slice(cut + 2)];
}

/**
 * Problem, approach, result as one stepper.
 *
 * It is built on radio inputs, so it works before and without JavaScript, by
 * keyboard (arrow keys move between steps) and by touch. Panels share one
 * grid cell on wide screens, so changing step never moves the page.
 */
export function Story({ project: p }: { project: ProjectEntry }) {
  const isStudy = p.kind === "practice";
  const [lead, rest] = splitLead(p.challenge);
  const steps = p.walkthrough?.steps;
  const decisions = p.work.slice(0, SHOWN);
  const more = p.work.slice(SHOWN);
  const decisionWord = isStudy ? "Design decision" : "Part of the build";

  // The tappable points of the diagram: its stages when the record walks through them, then the decisions.
  const points = [
    ...(steps ? p.flow.slice(0, 4).map((label, i) => ({ kind: "stage" as const, label, text: steps[i], n: i + 1 })) : []),
    ...decisions.map((text, i) => ({ kind: "decision" as const, label: `${decisionWord} ${i + 1}`, text, n: i + 1 })),
  ];
  const interactive = points.length > 1;
  const stagePoints = points.filter((point) => point.kind === "stage");
  const decisionPoints = points.filter((point) => point.kind === "decision");
  const name = `story-${p.id}`;
  const pointName = `point-${p.id}`;
  const pointId = (i: number) => `${pointName}-${i + 1}`;

  return (
    <div className={s.story} role="group" aria-label={`${p.name}: problem, approach and result`}>
      {STEPS.map((step, i) => (
        <input
          key={step}
          type="radio"
          name={name}
          id={`${name}-${i + 1}`}
          className={`${s.radio} ${s[`r${i + 1}`]}`}
          defaultChecked={i === 0}
          aria-label={step}
        />
      ))}

      <div className={s.steps}>
        {STEPS.map((step, i) => (
          <label key={step} htmlFor={`${name}-${i + 1}`} className={`${s.step} ${s[`l${i + 1}`]}`}>
            <b>{i + 1}</b>
            <span>{step}</span>
          </label>
        ))}
      </div>

      <div className={s.panels}>
        {/* 1. Problem */}
        <div className={`${s.panel} ${s.p1}`}>
          <p className={s.statement}>
            {lead} {rest ? <span>{rest}</span> : null}
          </p>
          <label htmlFor={`${name}-2`} className={s.next}>
            See the approach <span aria-hidden="true">→</span>
          </label>
        </div>

        {/* 2. Approach */}
        <div className={`${s.panel} ${s.p2}`}>
          <div className={s.board} data-rich={steps ? "" : undefined}>
            {interactive
              ? points.map((point, i) => (
                  <input
                    key={i}
                    type="radio"
                    name={pointName}
                    id={pointId(i)}
                    className={`${s.radio} ${s[`q${i + 1}`]}`}
                    defaultChecked={i === 0}
                    aria-label={point.kind === "stage" ? `Stage ${point.n}: ${point.label}` : point.label}
                  />
                ))
              : null}

            <h3 className={s.boardTitle}>{p.walkthrough?.title ?? "How it fits together"}</h3>

            <div className={s.track}>
              <i className={s.runner} aria-hidden="true">
                <i />
              </i>
              {p.flow.slice(0, 4).map((label, i) =>
                steps && interactive ? (
                  <label key={label} htmlFor={pointId(i)} className={`${s.stage4} ${s[`t${i + 1}`]}`}>
                    <b>{i + 1}</b>
                    <span>{label}</span>
                  </label>
                ) : (
                  <span key={label} className={s.stage4}>
                    <b>{i + 1}</b>
                    <span>{label}</span>
                  </span>
                ),
              )}
            </div>

            {interactive && decisionPoints.length > 0 ? (
              <div className={s.pins}>
                <span className={s.pinsLabel}>{isStudy ? "Design decisions" : "Parts of the build"}</span>
                {decisionPoints.map((point, i) => {
                  const at = stagePoints.length + i;
                  return (
                    <label key={at} htmlFor={pointId(at)} className={`${s.pin} ${s[`t${at + 1}`]}`}>
                      <span className="bp-sr">{decisionWord} </span>
                      {point.n}
                    </label>
                  );
                })}
              </div>
            ) : null}

            <div className={s.captions}>
              {points.map((point, i) => (
                <p key={i} className={`${s.caption} ${interactive ? s[`c${i + 1}`] : s.captionOnly}`} data-kind={point.kind}>
                  <strong>{point.kind === "stage" ? `${point.n}. ${point.label}` : point.label}</strong>
                  {point.text}
                </p>
              ))}
            </div>

            {more.length > 0 ? (
              <details className={s.fold}>
                <summary>Show all {p.work.length}</summary>
                <ul>
                  {more.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </details>
            ) : null}
          </div>
          <label htmlFor={`${name}-3`} className={s.next}>
            See the result <span aria-hidden="true">→</span>
          </label>
        </div>

        {/* 3. Result */}
        <div className={`${s.panel} ${s.p3}`}>
          <p className={`${s.statement} ${s.result}`}>
            <i aria-hidden="true">
              <svg viewBox="0 0 44 44" fill="none">
                <path d="M13 22.5l6 6L31 16" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </i>
            {p.outcome}
          </p>
          <a href="#start" className={s.next}>
            Start something like this <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>

      {isStudy ? <p className={s.studyLine}>{STUDY_LINE}</p> : null}
    </div>
  );
}
