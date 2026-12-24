"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { allMissionsWithPrice } from "@/content/missions";
import type { Referral } from "@/lib/intake/origin";
import { thankYouPath } from "@/lib/intake/thank-you";
import { ladder } from "@/content/ladder";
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

const goalIcons: Record<string,string> = {
 "new-product":"M12 3v18M3 12h18 M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
 "ship-stuck":"M5 19 19 5M6 5h13v13",
 "integrate-ai":"M8 3v3M16 3v3M8 18v3M16 18v3M3 8h3M3 16h3M18 8h3M18 16h3M6 6h12v12H6z M10 10h4v4h-4z",
 "prove-model":"M4 18V9m5 9V5m5 13v-5m5 5V8",
 "hold-production":"M2 12h5l3-8 4 16 3-8h5",
 "security-review":"M12 2 4 6v6q0 6 8 10 8-4 8-10V6z M9 12l2 2 4-4"
};
const stepMeta: Record<StepId, { n: string; kicker: string; question: string; hint: string }> = {
  goal: {
    n: "01",
    kicker: "The goal",
    question: "What’s your goal?",
    hint: "Pick a starting point or describe it in one sentence.",
  },
  stage: {
    n: "02",
    kicker: "Where it is",
    question: "Where is it today?",
    hint: "Choose the description that fits best. You can change it later.",
  },
  conditions: {
    n: "03",
    kicker: "Challenges",
    question: "Which issues have you run into?",
    hint: "Pick any that apply or continue without selecting one.",
  },
  constraints: {
    n: "04",
    kicker: "Constraints",
    question: "What constraints apply?",
    hint: "These details help us plan access, handover and review.",
  },
  timing: {
    n: "05",
    kicker: "Timing",
    question: "When would you like to start?",
    hint: "An approximate date helps us check availability.",
  },
  budget: {
    n: "06",
    kicker: "Budget",
    question: "What is the budget range?",
    hint: "Optional. We use this range to check whether the proposed scope fits.",
  },
};

type Submission = { id: string; emailed: boolean; stored: string } | null;

export function MissionBuilder({ referral }: { referral?: Referral }) {
  const router = useRouter();
  const initialMission = referral?.origin.mission;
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
  const requestId = useRef<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  /** Presentation only: answering the questions, or reading the finished brief. */
  const [view, setView] = useState<"ask" | "brief">("ask");
  const inputRef = useRef<HTMLInputElement>(null);
  const stageRef=useRef<HTMLDivElement>(null);
  const previousStep=useRef({stepIndex,view});
  useEffect(()=>{
   const previous=previousStep.current;
   if(previous.view===view && previous.stepIndex===stepIndex) return;
   previousStep.current={view,stepIndex};
   const panel=stageRef.current;
   if(panel && panel.getBoundingClientRect().top<68)panel.scrollIntoView({block:"start",behavior:reduce?"instant":"smooth"});
  },[stepIndex,view,reduce]);

  const step = STEP_IDS[stepIndex] ?? "goal";
  const result = useMemo(() => matchMissions(answers, missions), [answers, missions]);
  const top = result.matches[0] ?? null;
  const selectedGoal = goals.find((goal) => goal.id === answers.goalId);
  const starter = !top && selectedGoal?.mission === null
    ? ladder.find((offer) => offer.id === selectedGoal.ladderId)
    : undefined;
  const offer = top?.mission.ladder ?? starter;
  const suggestion = top?.mission.name ?? starter?.name;
  const canReview = answers.goalText.trim().length > 0;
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
    if (!canReview || submitting) return;
    requestId.current ??= crypto.randomUUID();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "mission-builder",
          website: honeypot,
          requestId: requestId.current,
          source: "start",
          origin: referral?.origin,
          name: contact.name.trim(),
          email: contact.email.trim(),
          consent: contact.consent,
          goal: answers.goalText,
          stage: answers.stage,
          conditions: answers.conditions,
          constraints: answers.constraints,
          timing: answers.timing,
          budget: answers.budget,
          recommended: top?.mission.slug ?? starter?.id ?? null,
          recommendedPrice: offer?.price ?? null,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        id?: string;
        stored?: string;
        emailed?: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.id) {
        throw new Error(data.error ?? "Submission failed");
      }

      setSubmission({
        id: data.id,
        emailed: Boolean(data.emailed),
        stored: data.stored ?? "local",
      });
      router.push(thankYouPath(data.id));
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
    requestId.current = null;
    setAnswers(emptyAnswers);
    setGoalDraft("");
    setContact({ name: "", email: "", consent: false });
    setTouched(false);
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
      label: "Challenges",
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

  function downloadBrief() {
    const text = [
      "Breakthrough Pulse  /  Pulse Brief",
      ...(referral ? [referral.referral] : []),
      "",
      ...lines.filter((line) => line.value).map((line) => line.label + " — " + line.value),
      "",
      ...(offer ? [suggestion, offer.price + " · " + offer.meter, offer.body] : []),
      ...(plan ? ["", "Proposed work", ...plan.deliverables, "", "Acceptance criteria", ...plan.acceptance, "", "Assumptions", ...plan.prerequisites, ...notes] : []),
      "",
      "Indicative scope only. Confirm timing, availability and terms with the studio.",
      brand.contact.email,
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    link.download = "pulse-brief.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  /* ── Sent ────────────────────────────────────────────────── */
  if (submission) {
    const localOnly = submission.stored === "local" && !submission.emailed;
    return (
      <div className="sp sp-sent">
        <div className="sp-sent-card">
          <p className="bp-chip bp-chip-mint">{localOnly ? "Saved locally" : "Brief saved"}</p>
          <h2 className="sp-sent-title">{localOnly ? "Email the studio to finish." : "Thanks for sharing your brief."}</h2>
          <p className="sp-sent-body">
            {localOnly
              ? "We could only save a local copy. Download it and send it to the address below so an engineer can review it."
              : "An engineer reviews new briefs and usually replies within one business day."}
          </p>

          <dl className="sp-sent-facts">
            <div>
              <dt>Reference</dt>
              <dd className="sp-mono">{submission.id}</dd>
            </div>
            <div>
              <dt>Where it is stored</dt>
              <dd>
                {submission.stored === "database" ? "Studio database" : submission.stored === "local" ? "Local copy" : "Previously saved"}
              </dd>
            </div>
            <div>
              <dt>Studio notification</dt>
              <dd>{submission.emailed ? "Sent" : "No new email sent"}</dd>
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
            <button type="button" onClick={downloadBrief} className="bp-btn bp-btn-pulse">
              Save my brief
            </button>
            <button type="button" onClick={restart} className="bp-btn bp-btn-quiet">
              Start again
            </button>
          </div>

          <p className="sp-fine">
            Write to{" "}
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
        <p className="sp-doc-title">Your brief</p>
        <span className="bp-chip">
          {answeredCount} / {STEP_IDS.length}
        </span>
      </div>

      <dl className="sp-doc-lines">
        {lines.map((line) => (
          <div key={line.label} data-current={line.step === stepIndex} className={line.value ? "sp-doc-line is-set" : "sp-doc-line"}>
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
                {line.value ?? (line.step === stepIndex ? "Editing" : "—")}
              </button>
            </dd>
          </div>
        ))}
      </dl>

      {!canReview&&!top?<div className="sp-paper">
    <svg aria-hidden viewBox="0 0 180 102" fill="none">
      <g transform="rotate(-10 84 50)"><rect x="42" y="16" width="84" height="92" rx="10" fill="#aebaff"/></g>
      <g transform="rotate(7 94 55)">
        <rect x="54" y="8" width="88" height="110" rx="11" fill="white" stroke="#cad2ff"/>
        <path stroke="#3445ef" strokeWidth="6" strokeLinecap="round" d="M71 29h25"/>
        <path stroke="#d5dcfa" strokeWidth="5" strokeLinecap="round" d="M71 47h52M71 58h43M71 69h52M71 80h32"/>
        <path fill="#ff6748" d="m112 77 34-45 9 7-34 45-14 8z"/>
      </g>
    </svg>
    <p>See your scope and price here as you answer.</p></div>:<div className="sp-doc-match" aria-live="polite">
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
              <span className="sp-match-label">Suggested starting point</span>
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
              <span className="sp-match-label">Suggested starting point</span>
              <span className="sp-match-name">
                {starter ? starter.name + " · " + starter.price : "Tell us about your project"}
              </span>
              <span className="sp-match-note">
                {starter?.body ?? result.emptyReason ??
                  "Choose a goal or stage to see a recommendation and its published price."}
              </span>
            </span>
          </div>
        )}
      </div>}

      {canReview&&<p className="sp-fine">
        An engineer confirms scope, availability and pricing before work starts.
      </p>}
    </aside>
  );

  /* ── The finished brief ──────────────────────────────────── */
  if (view === "brief") {
    return (
      <div ref={stageRef} className="sp sp-brief-view">
        <section id="brief" className="sp-brief" aria-labelledby="brief-heading">
          <div className="sp-brief-top">
            <button type="button" onClick={() => setView("ask")} className="sp-back">
              ← Edit my answers
            </button>
            <button type="button" onClick={downloadBrief} className="bp-btn bp-btn-quiet">
              Save my brief <span aria-hidden="true">↓</span>
            </button>
          </div>

          <div className="sp-brief-hero">
            {proof ? (
              <span className="sp-brief-art">
                <Poster lot={proof} />
              </span>
            ) : null}
            <div className="sp-brief-intro">
              <p className="bp-label">Pulse Brief · Draft</p>
              <h2 id="brief-heading" className="sp-brief-title">
                {suggestion ?? "A brief for review"}
              </h2>
              <p className="sp-brief-lede">
                {offer?.body ?? "Your brief needs an individual review before we can recommend an engagement. Send it to the studio for a free written response."}
              </p>
              {offer ? (
                <div className="sp-brief-price">
                  <span className="sp-brief-price-value">{offer.price}</span>
                  <span className="sp-brief-price-note">
                    {offer.name} · {offer.meter}
                  </span>
                  <Link href={offer.href + (referral ? "?" + new URLSearchParams(referral.origin) : "")}>See offer</Link>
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
                    <h3 className="sp-h">Relevant specialists</h3>
                    <p className="sp-text">We confirm who can join before you commit. Independent collaborators participate by agreement.</p>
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
              <h3 className="sp-send-title">Ask for an engineer’s review</h3>
              <p className="sp-text">
                We’ll confirm the best starting point, flag any open questions and explain what it would cost. The reply is free.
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
                  required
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
                  required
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
                {submitting ? "Sending…" : "Send my brief"}
                {!submitting ? (
                  <span className="bp-btn-arrow" aria-hidden="true">
                    →
                  </span>
                ) : null}
              </button>

              <p className="sp-fine">
                We use your contact details only to reply to this enquiry. Keep credentials and confidential information out of your brief.
              </p>
            </form>
          </div>
        </section>
      </div>
    );
  }

  /* ── The questions ───────────────────────────────────────── */
  return (
    <div ref={stageRef} className="sp">
      <div className="sp-ask">
        <div className="sp-progress">
          <p className="sp-progress-label" aria-live="polite">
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
                <div className="sp-chips sp-goals">
                  {goals.map((goal) => (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => pickGoal(goal.label, goal.id)}
                      aria-pressed={answers.goalId === goal.id}
                      className={answers.goalId === goal.id ? "sp-chip is-on" : "sp-chip"}
                    >
                      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={goalIcons[goal.id]}/></svg>{goal.label}
                    </button>
                  ))}
                </div>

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
                    placeholder="Or describe your project…"
                    className="sp-input sp-input-lg"
                    aria-label="What’s your goal?"
                  />
                </form>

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
            <button type="button" onClick={() => {
              if (canReview) setView("brief");
              else { setStepIndex(0); setTouched(true); }
            }} className="bp-btn bp-btn-pulse">
              See my brief
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </button>
          )}
          {canReview && stepIndex < STEP_IDS.length - 1 ? (
            <button type="button" onClick={() => setView("brief")} className="sp-skip">
              Skip to my brief
            </button>
          ) : null}
          {answeredCount>0&&<button type="button" onClick={restart} className="sp-skip sp-skip-end">
            Start over
          </button>}
        </div>
      </div>

      {liveBrief}
    </div>
  );
}
