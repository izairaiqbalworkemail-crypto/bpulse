"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { allMissionsWithPrice } from "@/content/missions";
import { goals } from "@/content/goals";
import { brand } from "@/config/brand";
import { findLot } from "@/content/lots";
import { Portrait } from "@/components/pulse/Portrait";
import { Poster } from "@/components/pulse/Poster";
import {
  budgets,
  buildPlan,
  conditions,
  conditionGroups,
  constraintNotes,
  constraints,
  emptyAnswers,
  matchMissions,
  stages,
  timings,
  type BuilderAnswers,
  type ConstraintId,
} from "@/components/start/builder-logic";
import type { SignalId } from "@/content/signals";

const ease = [0.22, 1, 0.36, 1] as const;

const STEP_IDS = ["goal", "stage", "conditions", "constraints", "timing", "budget"] as const;
type StepId = (typeof STEP_IDS)[number];

const stepMeta: Record<StepId, { n: string; kicker: string; question: string; hint: string }> = {
  goal: {
    n: "01",
    kicker: "The goal",
    question: "What are you trying to do?",
    hint: "Say it the way you would say it to a colleague. Pick a starting point or write your own.",
  },
  stage: {
    n: "02",
    kicker: "Where it is",
    question: "Where is it today?",
    hint: "The closest one. You can change it.",
  },
  conditions: {
    n: "03",
    kicker: "What is true",
    question: "What is true about the build?",
    hint: "Pick everything that is true. These are conditions we have seen before, in our words.",
  },
  constraints: {
    n: "04",
    kicker: "Constraints",
    question: "What constraints apply?",
    hint: "Optional. These change what the brief warns you about, not the price.",
  },
  timing: {
    n: "05",
    kicker: "Timing",
    question: "When does this need to be true?",
    hint: "This changes how quickly a person can look. It does not change the price.",
  },
  budget: {
    n: "06",
    kicker: "Budget",
    question: "What is the budget range?",
    hint: "Optional. The published prices are on every mission, so this is only to check the shape fits.",
  },
};

type Submission = { id: string; emailed: boolean; stored: string } | null;

export function MissionBuilder({ initialMission }: { initialMission?: string }) {
  const missions = useMemo(() => allMissionsWithPrice(), []);
  const reduce = useReducedMotion();

  const preset = initialMission
    ? goals.find((goal) => goal.mission === initialMission)
    : undefined;

  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<BuilderAnswers>(() =>
    preset
      ? { ...emptyAnswers, goalId: preset.id, goalText: preset.label }
      : emptyAnswers,
  );
  const [goalDraft, setGoalDraft] = useState(preset ? preset.label : "");
  const [touched, setTouched] = useState(false);
  const [contact, setContact] = useState({ name: "", email: "", consent: false });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<Submission>(null);
  const [requestId] = useState(() => globalThis.crypto.randomUUID());
  const [honeypot, setHoneypot] = useState("");
  /** Presentation only: answering the questions, or reading the finished brief. */
  const [view, setView] = useState<"ask" | "brief">("ask");
  const inputRef = useRef<HTMLInputElement>(null);

  const step = STEP_IDS[stepIndex] ?? "goal";
  const result = useMemo(() => matchMissions(answers, missions), [answers, missions]);
  const top = result.matches[0] ?? null;
  const plan = top ? buildPlan(top.mission) : null;
  const notes = top ? constraintNotes(answers, top.mission) : [];

  const answeredCount = STEP_IDS.filter((id) => {
    if (id === "goal") return answers.goalText.trim().length > 0;
    if (id === "stage") return answers.stage !== null;
    if (id === "conditions") return answers.conditions.length > 0;
    if (id === "constraints") return answers.constraints.length > 0;
    if (id === "timing") return answers.timing !== null;
    return answers.budget !== null;
  }).length;


  function set<K extends keyof BuilderAnswers>(key: K, value: BuilderAnswers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setTouched(false);
  }

  function pickGoal(label: string, id: string | null) {
    setGoalDraft(label);
    set("goalText", label);
    set("goalId", id);
  }

  function toggleCondition(signal: SignalId) {
    set(
      "conditions",
      answers.conditions.includes(signal)
        ? answers.conditions.filter((item) => item !== signal)
        : [...answers.conditions, signal],
    );
  }

  function toggleConstraint(id: ConstraintId) {
    set(
      "constraints",
      answers.constraints.includes(id)
        ? answers.constraints.filter((item) => item !== id)
        : [...answers.constraints, id],
    );
  }

  function next() {
    if (step === "goal" && goalDraft.trim().length === 0) {
      setTouched(true);
      return;
    }
    if (step === "stage" && answers.stage === null) {
      setTouched(true);
      return;
    }
    setTouched(false);
    setStepIndex((value) => Math.min(STEP_IDS.length - 1, value + 1));
  }

  function back() {
    setTouched(false);
    setStepIndex((value) => Math.max(0, value - 1));
  }

  async function submit() {
    if (!contact.name.trim() || !contact.email.trim() || !contact.consent) {
      setError("A name, an email, and the consent box. That is all this needs.");
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "mission-builder",
          website: honeypot,
          requestId,
          name: contact.name.trim(),
          email: contact.email.trim(),
          consent: contact.consent,
          goal: answers.goalText,
          stage: answers.stage,
          conditions: answers.conditions,
          constraints: answers.constraints,
          timing: answers.timing,
          budget: answers.budget,
          recommended: top?.mission.slug ?? null,
          recommendedPrice: top?.mission.ladder.price ?? null,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        id?: string;
        stored?: string;
        emailed?: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Submission failed");
      }

      setSubmission({
        id: data.id ?? requestId,
        emailed: Boolean(data.emailed),
        stored: data.stored ?? "local",
      });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Something went wrong sending this. Nothing was filed.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function restart() {
    setAnswers(emptyAnswers);
    setGoalDraft("");
    setContact({ name: "", email: "", consent: false });
    setSubmission(null);
    setError(null);
    setStepIndex(0);
    setView("ask");
  }

  const proof = top ? (top.mission.proof.map((slug) => findLot(slug)).find(Boolean) ?? null) : null;
  const stageLabel = stages.find((item) => item.id === answers.stage)?.label ?? null;
  const picked = (ids: readonly string[], all: readonly { id: string; label: string }[]) =>
    all.filter((item) => ids.includes(item.id)).map((item) => item.label);

  /** What the brief holds so far; each line opens the question that fills it. */
  const lines: { step: number; label: string; value: string | null }[] = [
    { step: 0, label: "Goal", value: answers.goalText || null },
    { step: 1, label: "Stage", value: stageLabel },
    {
      step: 2,
      label: "What is true",
      value: answers.conditions.length ? picked(answers.conditions, conditions).join("; ") : null,
    },
    {
      step: 3,
      label: "Constraints",
      value: answers.constraints.length ? picked(answers.constraints, constraints).join("; ") : null,
    },
    { step: 4, label: "Timing", value: answers.timing },
    { step: 5, label: "Budget", value: answers.budget },
  ];

  /* ── Sent ────────────────────────────────────────────────── */
  if (submission) {
    return (
      <div className="sp sp-sent">
        <div className="sp-sent-card">
          <p className="bp-chip bp-chip-mint">Sent to the studio · awaiting a reply</p>
          <h2 className="sp-sent-title">Your brief is with us. A person reads it next.</h2>
          <p className="sp-sent-body">
            Nobody has replied yet. A named engineer reads new briefs in the order
            they come in, usually within one business day.
          </p>

          <dl className="sp-sent-facts">
            <div>
              <dt>Reference</dt>
              <dd className="sp-mono">{submission.id}</dd>
            </div>
            <div>
              <dt>Where it is stored</dt>
              <dd>
                {submission.stored === "database"
                  ? "Studio database"
                  : "Studio local store — the database is unreachable from this environment"}
              </dd>
            </div>
            <div>
              <dt>Email copy</dt>
              <dd>{submission.emailed ? "Sent" : "Not sent — no delivery channel configured"}</dd>
            </div>
            {top ? (
              <div>
                <dt>Recommended</dt>
                <dd>
                  <Link href={`/missions/${top.mission.slug}`}>{top.mission.name}</Link> ·{" "}
                  {top.mission.ladder.price}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="sp-actions">
            <Link href="/work" className="bp-btn bp-btn-pulse">
              Look at the work while you wait
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <button type="button" onClick={restart} className="bp-btn bp-btn-quiet">
              Start again
            </button>
          </div>

          <p className="sp-fine">
            If you would rather not wait, write to{" "}
            <a href={`mailto:${brand.contact.email}`}>{brand.contact.email}</a> and quote the
            reference above.
          </p>
        </div>
      </div>
    );
  }

  /* ── The live brief: the document that fills in as you answer ── */
  const liveBrief = (
    <aside className="sp-doc" aria-label="Your project brief so far">
      <div className="sp-doc-head">
        <p className="sp-doc-title">Your project brief</p>
        <span className="bp-chip">
          {answeredCount} of {STEP_IDS.length} answered
        </span>
      </div>

      <dl className="sp-doc-lines">
        {lines.map((line) => (
          <div key={line.label} className={line.value ? "sp-doc-line is-set" : "sp-doc-line"}>
            <dt>{line.label}</dt>
            <dd>
              <button
                type="button"
                onClick={() => {
                  setView("ask");
                  setStepIndex(line.step);
                }}
                aria-label={`${line.label}: ${line.value ?? "not answered"}. Edit`}
              >
                {line.value ?? "Not answered yet"}
              </button>
            </dd>
          </div>
        ))}
      </dl>

      <div className="sp-doc-match" aria-live="polite">
        {top ? (
          <motion.div
            key={top.mission.slug}
            className="sp-match"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease }}
          >
            {proof ? (
              <span className="sp-match-art">
                <Poster lot={proof} />
              </span>
            ) : null}
            <span className="sp-match-body">
              <span className="sp-match-label">Closest engagement</span>
              <span className="sp-match-name">{top.mission.name}</span>
              <span className="sp-match-price">
                {top.mission.ladder.name} · {top.mission.ladder.price}
              </span>
              <span className="bp-faces">
                {top.mission.people.map((person) => (
                  <Portrait key={person.id} person={person} sizes="30px" />
                ))}
              </span>
            </span>
          </motion.div>
        ) : (
          <div className="sp-match sp-match-empty">
            <span className="sp-match-body">
              <span className="sp-match-label">Closest engagement</span>
              <span className="sp-match-name">
                {result.emptyReason ? "Nothing we have done matches yet." : "Not enough to name one yet."}
              </span>
              <span className="sp-match-note">
                {result.emptyReason ??
                  "Pick a stage or something that is true, and the closest engagement opens here."}
              </span>
            </span>
          </div>
        )}
      </div>

      <p className="sp-fine">
        Matched by published rules, not a model. It is a recommendation, not a
        diagnosis or a quote, and nothing is sent until you ask.
      </p>
    </aside>
  );

  /* ── The finished brief ──────────────────────────────────── */
  if (view === "brief") {
    return (
      <div className="sp sp-brief-view">
        <section id="brief" className="sp-brief" aria-labelledby="brief-heading">
          <div className="sp-brief-top">
            <button type="button" onClick={() => setView("ask")} className="sp-back">
              ← Edit my answers
            </button>
            <span className="bp-chip bp-chip-mist">A recommendation, not a quote</span>
          </div>

          <div className="sp-brief-hero">
            {proof ? (
              <span className="sp-brief-art">
                <Poster lot={proof} />
              </span>
            ) : null}
            <div className="sp-brief-intro">
              <p className="bp-label">Your brief</p>
              <h2 id="brief-heading" className="sp-brief-title">
                {top ? top.mission.name : "No engagement named yet."}
              </h2>
              <p className="sp-brief-lede">
                {top
                  ? `Matched from ${top.reasons.length} ${
                      top.reasons.length === 1 ? "reason" : "reasons"
                    } over the published engagements. Read the reasons, argue with them, then decide.`
                  : "The rules found nothing we have done that shares what you described. That is a real answer, not a failure. Send it anyway and a person will read it."}
              </p>
              {top ? (
                <div className="sp-brief-price">
                  <span className="sp-brief-price-value">{top.mission.ladder.price}</span>
                  <span className="sp-brief-price-note">
                    {top.mission.ladder.name} · {top.mission.ladder.meter}
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="sp-brief-grid">
            <div className="sp-brief-main">
              {top ? (
                <div className="sp-block">
                  <h3 className="sp-h">Why this one</h3>
                  <ul className="sp-ticks">
                    {top.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {top && plan ? (
                <>
                  <div className="sp-block">
                    <h3 className="sp-h">Preliminary approach</h3>
                    <ol className="sp-plan">
                      {plan.deliverables.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="sp-block">
                    <h3 className="sp-h">How you know it worked</h3>
                    <ul className="sp-ticks">
                      {plan.acceptance.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="sp-block">
                    <h3 className="sp-h">Who would take it</h3>
                    <ul className="sp-people">
                      {top.mission.people.map((person) => (
                        <li key={person.id}>
                          <Link href={`/team/${person.id}`} className="sp-person">
                            <Portrait person={person} sizes="48px" className="sp-person-face" />
                            <span>
                              <span className="sp-person-name">{person.name}</span>
                              <span className="sp-person-role">{person.role}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="sp-block sp-two">
                    <div>
                      <h3 className="sp-h">Scope assumptions</h3>
                      <ul className="sp-plain">
                        {plan.prerequisites.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="sp-h">What this brief does not know</h3>
                      <p className="sp-text">{plan.unknowns}</p>
                      {notes.length > 0 ? (
                        <ul className="sp-warnings">
                          {notes.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                </>
              ) : null}

              <div className="sp-block">
                <h3 className="sp-h">What you told us</h3>
                <dl className="sp-told">
                  {lines.map((line) => (
                    <div key={line.label}>
                      <dt>{line.label}</dt>
                      <dd>{line.value ?? "—"}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* ── Send ─────────────────────────────────────────── */}
            <form
              className="sp-send"
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
            >
              <h3 className="sp-send-title">Send this brief to a named engineer</h3>
              <p className="sp-text">
                A person reads it and writes back: whether this is the right
                engagement, what we could not tell from your description, and what
                a Check would cost. Nothing is charged for the reply.
              </p>

              <input
                type="text"
                name="website"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="sp-trap"
              />

              <label className="sp-field">
                <span>Name</span>
                <input
                  type="text"
                  value={contact.name}
                  onChange={(event) => setContact((prev) => ({ ...prev, name: event.target.value }))}
                  placeholder="Full name"
                  className="sp-input"
                  autoComplete="name"
                />
              </label>

              <label className="sp-field">
                <span>Email</span>
                <input
                  type="email"
                  value={contact.email}
                  onChange={(event) => setContact((prev) => ({ ...prev, email: event.target.value }))}
                  placeholder="you@company.com"
                  className="sp-input"
                  autoComplete="email"
                />
              </label>

              <label className="sp-consent">
                <input
                  type="checkbox"
                  checked={contact.consent}
                  onChange={(event) =>
                    setContact((prev) => ({ ...prev, consent: event.target.checked }))
                  }
                />
                <span>
                  I agree that Breakthrough Pulse may store this brief and reply to
                  this address. I can ask for it to be deleted at any time.
                </span>
              </label>

              {error ? (
                <p className="sp-error" role="alert">
                  {error}{" "}
                  <a href={`mailto:${brand.contact.email}`}>Write to {brand.contact.email} instead</a>.
                </p>
              ) : null}

              <button type="submit" disabled={submitting} className="bp-btn bp-btn-pulse sp-submit">
                {submitting ? "Sending…" : "Request human review"}
                {!submitting ? (
                  <span className="bp-btn-arrow" aria-hidden="true">
                    →
                  </span>
                ) : null}
              </button>

              <p className="sp-fine">
                We store what you send so the studio can read it. We do not add you
                to a list. If the studio&rsquo;s database is unreachable, the brief is
                written to the local store and the page tells you which one held it.
                Nothing is shown as received until the server confirms it.
              </p>
            </form>
          </div>
        </section>
      </div>
    );
  }

  /* ── The questions ───────────────────────────────────────── */
  return (
    <div className="sp">
      <div className="sp-ask">
        <div className="sp-progress">
          <p className="sp-progress-label">
            Question {stepIndex + 1} of {STEP_IDS.length}
            <span>{stepMeta[step].kicker}</span>
          </p>
          <ol className="sp-progress-bar" aria-label="Progress">
            {STEP_IDS.map((id, index) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setStepIndex(index)}
                  aria-current={index === stepIndex ? "step" : undefined}
                  aria-label={`Question ${index + 1}: ${stepMeta[id].kicker}`}
                  className={
                    index === stepIndex ? "sp-seg is-on" : index < stepIndex ? "sp-seg is-done" : "sp-seg"
                  }
                />
              </li>
            ))}
          </ol>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            className="sp-panel"
            initial={reduce ? false : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: -14 }}
            transition={{ duration: 0.3, ease }}
          >
            <h2 className="sp-question">{stepMeta[step].question}</h2>
            <p className="sp-hint">{stepMeta[step].hint}</p>

            {preset && stepIndex === 0 ? (
              <p className="sp-context">
                You came from{" "}
                <Link href={`/missions/${preset.mission ?? ""}`}>{preset.label}</Link>. It is
                pre-filled. Change it if it is wrong.
              </p>
            ) : null}

            {step === "goal" ? (
              <div className="sp-answer">
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    next();
                  }}
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={goalDraft}
                    onChange={(event) => {
                      const value = event.target.value;
                      setGoalDraft(value);
                      const hit = goals.find(
                        (goal) => goal.label.toLowerCase() === value.trim().toLowerCase(),
                      );
                      set("goalText", value.trim());
                      set("goalId", hit ? hit.id : null);
                    }}
                    placeholder="e.g. A booking app for clinics, with an AI assistant"
                    className="sp-input sp-input-lg"
                    aria-label="What are you trying to do?"
                  />
                </form>

                <p className="sp-sub">Or start from one of these</p>
                <div className="sp-chips">
                  {goals.map((goal) => (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => pickGoal(goal.label, goal.id)}
                      aria-pressed={answers.goalId === goal.id}
                      className={answers.goalId === goal.id ? "sp-chip is-on" : "sp-chip"}
                    >
                      {goal.label}
                    </button>
                  ))}
                </div>

                {touched && goalDraft.trim().length === 0 ? (
                  <p className="sp-error" role="alert">
                    Write a line, or pick one of the starting points.
                  </p>
                ) : null}
              </div>
            ) : null}

            {step === "stage" ? (
              <div className="sp-answer">
                <div className="sp-options">
                  {stages.map((option) => {
                    const on = answers.stage === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => set("stage", option.id)}
                        aria-pressed={on}
                        className={on ? "sp-option is-on" : "sp-option"}
                      >
                        <span className="sp-option-mark" aria-hidden="true" />
                        <span className="sp-option-label">{option.label}</span>
                        <span className="sp-option-detail">{option.detail}</span>
                      </button>
                    );
                  })}
                </div>
                {touched && answers.stage === null ? (
                  <p className="sp-error" role="alert">
                    Pick the closest one. You can change it later.
                  </p>
                ) : null}
              </div>
            ) : null}

            {step === "conditions" ? (
              <div className="sp-answer">
                {conditionGroups.map((group) => (
                  <div key={group} className="sp-group">
                    <p className="sp-sub">{group}</p>
                    <div className="sp-chips">
                      {conditions
                        .filter((item) => item.group === group)
                        .map((item) => {
                          const on = answers.conditions.includes(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => toggleCondition(item.id)}
                              aria-pressed={on}
                              className={on ? "sp-chip sp-chip-check is-on" : "sp-chip sp-chip-check"}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
                <p className="sp-fine">
                  {answers.conditions.length === 0
                    ? "None picked. You can skip this and the stage alone will do the matching."
                    : `${answers.conditions.length} picked.`}
                </p>
              </div>
            ) : null}

            {step === "constraints" ? (
              <div className="sp-answer">
                <div className="sp-chips">
                  {constraints.map((item) => {
                    const on = answers.constraints.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleConstraint(item.id)}
                        aria-pressed={on}
                        className={on ? "sp-chip sp-chip-check is-on" : "sp-chip sp-chip-check"}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {step === "timing" ? (
              <div className="sp-answer">
                <div className="sp-chips sp-chips-lg">
                  {timings.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => set("timing", option)}
                      aria-pressed={answers.timing === option}
                      className={answers.timing === option ? "sp-chip is-on" : "sp-chip"}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === "budget" ? (
              <div className="sp-answer">
                <div className="sp-chips sp-chips-lg">
                  {budgets.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => set("budget", option)}
                      aria-pressed={answers.budget === option}
                      className={answers.budget === option ? "sp-chip is-on" : "sp-chip"}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <div className="sp-nav">
          {stepIndex > 0 ? (
            <button type="button" onClick={back} className="bp-btn bp-btn-quiet">
              Back
            </button>
          ) : null}
          {stepIndex < STEP_IDS.length - 1 ? (
            <button type="button" onClick={next} className="bp-btn bp-btn-pulse">
              Continue
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </button>
          ) : (
            <button type="button" onClick={() => setView("brief")} className="bp-btn bp-btn-pulse">
              See my brief
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </button>
          )}
          {answeredCount > 0 && stepIndex < STEP_IDS.length - 1 ? (
            <button type="button" onClick={() => setView("brief")} className="sp-skip">
              Skip to my brief
            </button>
          ) : null}
          <button type="button" onClick={restart} className="sp-skip sp-skip-end">
            Start over
          </button>
        </div>
      </div>

      {liveBrief}
    </div>
  );
}
