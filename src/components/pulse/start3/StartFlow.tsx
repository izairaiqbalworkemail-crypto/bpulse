"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { brand } from "@/config/brand";
import { goals, resolveGoal } from "@/content/goals";
import { ladder } from "@/content/ladder";
import { offerEndLabel, offerPrice } from "@/content/launch-offer";
import { findLot } from "@/content/lots";
import { allMissionsWithPrice } from "@/content/missions";
import { findProject, projectStatusLabel } from "@/content/projects";
import type { SignalId } from "@/content/signals";
import type { Referral } from "@/lib/intake/origin";
import { thankYouPath } from "@/lib/intake/thank-you";
import {
  budgets,
  buildPlan,
  conditionGroups,
  conditions,
  constraintNotes,
  constraints,
  emptyAnswers,
  matchMissions,
  stages,
  timings,
  type BuilderAnswers,
  type ConstraintId,
  type StageId,
} from "@/components/start/builder-logic";
import { Portrait } from "@/components/pulse/Portrait";
import { ProjectIllustration } from "@/components/pulse/work/ProjectIllustration";
import { Icon } from "./icons";
import { Logo } from "@/components/Logo";
import s from "./s3.module.css";

/**
 * Start a project, as a conversation. The questions, the matching rules, the
 * validation messages, the consent box and the submission are the ones the
 * live builder uses (`builder-logic.ts` and the same POST to /api/contact);
 * only the presentation is new.
 */

const ease = [0.2, 0.7, 0.1, 1] as const;
const STEP_IDS = ["goal", "stage", "conditions", "constraints", "timing", "budget"] as const;
type StepId = (typeof STEP_IDS)[number];
const REVIEW = STEP_IDS.length;
const DRAFT_KEY = "bp-start-draft-v3";

const stepMeta: Record<StepId, { kicker: string; question: string; hint: string }> = {
  goal: {
    kicker: "Goal",
    question: "What are you building?",
    hint: "Choose a starting point or tell us in your own words.",
  },
  stage: {
    kicker: "Stage",
    question: "Where does it stand?",
    hint: "Pick the closest match. You can edit any answer in your brief.",
  },
  conditions: {
    kicker: "Challenges",
    question: "What is going wrong?",
    hint: "Choose any issues across the four categories, or skip this step.",
  },
  constraints: {
    kicker: "Constraints",
    question: "What should we not miss?",
    hint: "These details help us plan access, handover and review.",
  },
  timing: {
    kicker: "Timing",
    question: "When do you need it?",
    hint: "An approximate date helps us check availability.",
  },
  budget: {
    kicker: "Budget",
    question: "What can you spend?",
    hint: "Optional. We use this range to check whether the proposed scope fits.",
  },
};

type Submission = { id: string; emailed: boolean; stored: string } | null;
type Draft = { origin: string; answers: BuilderAnswers; goalDraft: string; step: number };

function readDraft(): Draft | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Draft>;
    const a = data.answers;
    if (
      !a ||
      typeof a.goalText !== "string" ||
      !Array.isArray(a.conditions) ||
      !Array.isArray(a.constraints)
    ) {
      return null;
    }
    return {
      origin: typeof data.origin === "string" ? data.origin : "",
      goalDraft: typeof data.goalDraft === "string" ? data.goalDraft : a.goalText,
      step: typeof data.step === "number" ? Math.max(0, Math.min(REVIEW, Math.round(data.step))) : 0,
      answers: {
        goalText: a.goalText,
        goalId: goals.some((goal) => goal.id === a.goalId) ? a.goalId : null,
        stage: stages.some((item) => item.id === a.stage) ? a.stage : null,
        conditions: conditions.filter((item) => a.conditions.includes(item.id)).map((item) => item.id),
        constraints: constraints.filter((item) => a.constraints.includes(item.id)).map((item) => item.id),
        timing: (timings as readonly string[]).includes(a.timing ?? "") ? a.timing : null,
        budget: (budgets as readonly string[]).includes(a.budget ?? "") ? a.budget : null,
      },
    };
  } catch {
    return null;
  }
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLTextAreaElement || target.isContentEditable) return true;
  return target instanceof HTMLInputElement && !["radio", "checkbox"].includes(target.type);
}

/** The heading takes focus when a new question arrives, so it is announced. */
function Question({ id, focus, children }: { id: string; focus: boolean; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) ref.current?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <h1 id={id} ref={ref} tabIndex={-1} className={s.question}>
      {children}
    </h1>
  );
}

export function StartFlow({
  referral,
  contextArt,
  callHref,
}: {
  referral?: Referral;
  /** The designed cover or portrait of where the visitor came from. */
  contextArt?: ReactNode;
  callHref: string;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const missions = useMemo(() => allMissionsWithPrice(), []);
  const query = referral ? `?${new URLSearchParams(referral.origin)}` : "";
  const initialMission = referral?.origin.mission;
  const preset = initialMission ? goals.find((goal) => goal.mission === initialMission) : undefined;

  const [stepIndex, setStepIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<BuilderAnswers>(() =>
    preset ? { ...emptyAnswers, goalId: preset.id, goalText: preset.label } : emptyAnswers,
  );
  const [goalDraft, setGoalDraft] = useState(preset ? preset.label : "");
  const [touched, setTouched] = useState(false);
  const [contact, setContact] = useState({ name: "", email: "", consent: false });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<Submission>(null);
  const [honeypot, setHoneypot] = useState("");
  const [group, setGroup] = useState<(typeof conditionGroups)[number]>(conditionGroups[0]);
  const [briefOpen, setBriefOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  const requestId = useRef<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const briefRef = useRef<HTMLElement>(null);
  const pointer = useRef(false);
  const advance = useRef<number | null>(null);

  /* ── Draft: restored once after hydration, saved on every change ── */
  useEffect(() => {
    const draft = readDraft();
    const frame = window.requestAnimationFrame(() => {
      if (draft && (draft.origin === query || !preset)) {
        setAnswers(draft.answers);
        setGoalDraft(draft.goalDraft);
        setStepIndex(draft.step === REVIEW && !draft.answers.goalText.trim() ? 0 : draft.step);
      }
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
    // Restored once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready || submission) return;
    try {
      const empty =
        !answers.goalText &&
        !answers.stage &&
        !answers.conditions.length &&
        !answers.constraints.length &&
        !answers.timing &&
        !answers.budget &&
        !goalDraft;
      if (empty) window.sessionStorage.removeItem(DRAFT_KEY);
      else {
        const draft: Draft = { origin: query, answers, goalDraft, step: stepIndex };
        window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      }
    } catch {
      /* Private mode: the draft simply lives in memory. */
    }
  }, [ready, submission, answers, goalDraft, stepIndex, query]);

  /* ── The same derivations the live builder makes ── */
  const step: StepId | "review" = stepIndex === REVIEW ? "review" : (STEP_IDS[stepIndex] ?? "goal");
  const result = useMemo(() => matchMissions(answers, missions), [answers, missions]);
  const top = result.matches[0] ?? null;
  const selectedGoal = goals.find((goal) => goal.id === answers.goalId);
  const starter =
    !top && selectedGoal?.mission === null
      ? ladder.find((offer) => offer.id === selectedGoal.ladderId)
      : undefined;
  const offer = top?.mission.ladder ?? starter;
  const suggestion = top?.mission.name ?? starter?.name;
  const canReview = answers.goalText.trim().length > 0;
  const plan = top ? buildPlan(top.mission) : null;
  const notes = top ? constraintNotes(answers, top.mission) : [];

  const starterGoal = useMemo(
    () => (starter && selectedGoal ? resolveGoal(selectedGoal) : null),
    [starter, selectedGoal],
  );
  const people = top ? top.mission.people : (starterGoal?.people ?? []);
  const lot = top
    ? (top.mission.proof.map((slug) => findLot(slug)).find(Boolean) ?? null)
    : (starterGoal?.lot ?? null);
  const proof = lot ? (findProject(lot.slug) ?? null) : null;
  const deal = offer ? offerPrice(offer.id) : null;

  const stageLabel = stages.find((item) => item.id === answers.stage)?.label ?? null;
  const picked = (ids: readonly string[], all: readonly { id: string; label: string }[]) =>
    all.filter((item) => ids.includes(item.id)).map((item) => item.label);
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
  const answeredCount = lines.filter((line) => line.value).length;

  /* ── Moving between questions ── */
  function goTo(index: number) {
    if (advance.current) window.clearTimeout(advance.current);
    advance.current = null;
    setTouched(false);
    const target = Math.max(0, Math.min(REVIEW, index));
    if (target === stepIndex) return;
    setDir(target > stepIndex ? 1 : -1);
    setMoved(true);
    setStepIndex(target);
  }

  useEffect(() => {
    if (!moved) return;
    const node = stageRef.current;
    if (node && node.getBoundingClientRect().top < 60) {
      node.scrollIntoView({ block: "start", behavior: reduce ? "instant" : "smooth" });
    }
  }, [stepIndex, reduce, moved]);

  useEffect(
    () => () => {
      if (advance.current) window.clearTimeout(advance.current);
    },
    [],
  );

  function set<K extends keyof BuilderAnswers>(key: K, value: BuilderAnswers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setTouched(false);
  }

  /** A single choice made by pointer or number key moves on by itself. */
  function soon() {
    if (advance.current) window.clearTimeout(advance.current);
    const from = stepIndex;
    advance.current = window.setTimeout(() => goTo(from + 1), reduce ? 120 : 420);
  }

  function pickGoal(id: string, auto: boolean) {
    const goal = goals.find((item) => item.id === id);
    if (!goal) return;
    setGoalDraft(goal.label);
    setAnswers((prev) => ({ ...prev, goalText: goal.label, goalId: goal.id }));
    setTouched(false);
    if (auto) soon();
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
    if (step === "review") return;
    if (step === "goal" && goalDraft.trim().length === 0) {
      setTouched(true);
      return;
    }
    if (step === "stage" && answers.stage === null) {
      setTouched(true);
      return;
    }
    if (stepIndex === REVIEW - 1 && !canReview) {
      goTo(0);
      setTouched(true);
      return;
    }
    goTo(stepIndex + 1);
  }

  function back() {
    goTo(stepIndex - 1);
  }

  function choose(index: number) {
    if (step === "goal") {
      const goal = goals[index];
      if (goal) pickGoal(goal.id, true);
    } else if (step === "stage") {
      const option = stages[index];
      if (option) {
        set("stage", option.id);
        soon();
      }
    } else if (step === "conditions") {
      const option = conditions.filter((item) => item.group === group)[index];
      if (option) toggleCondition(option.id);
    } else if (step === "constraints") {
      const option = constraints[index];
      if (option) toggleConstraint(option.id);
    } else if (step === "timing") {
      const option = timings[index];
      if (option) {
        set("timing", option);
        soon();
      }
    } else if (step === "budget") {
      const option = budgets[index];
      if (option) {
        set("budget", option);
        soon();
      }
    }
  }

  /* Keyboard: 1 to 9 choose, Enter continues, Backspace goes back. */
  const keys = useRef({ choose, next, back });
  useEffect(() => {
    keys.current = { choose, next, back };
  });
  const live = !submission && step !== "review";
  useEffect(() => {
    if (!live) return;
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      if (isTyping(event.target)) return;
      const el = event.target instanceof HTMLElement ? event.target : null;
      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault();
        keys.current.choose(Number(event.key) - 1);
      } else if (event.key === "Enter") {
        if (el && el.closest("a, button, summary")) return;
        event.preventDefault();
        keys.current.next();
      } else if (event.key === "Backspace") {
        event.preventDefault();
        keys.current.back();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live]);

  /* ── The real submission: the same request the live builder sends ── */
  async function submit() {
    if (!contact.name.trim() || !contact.email.trim() || !contact.consent) {
      setError("Enter your name and email, then check the consent box to send your brief.");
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

      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* nothing to clear */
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
    setSubmission(null);
    setError(null);
    setBriefOpen(false);
    goTo(0);
  }

  function downloadBrief() {
    const text = [
      "Breakthrough Pulse  /  Pulse Brief",
      ...(referral ? [referral.referral] : []),
      "",
      ...lines.filter((line) => line.value).map((line) => line.label + " — " + line.value),
      "",
      ...(offer ? [suggestion, offer.price + " · " + offer.meter, offer.body] : []),
      ...(plan
        ? [
            "",
            "Proposed work",
            ...plan.deliverables,
            "",
            "Acceptance criteria",
            ...plan.acceptance,
            "",
            "Assumptions",
            ...plan.prerequisites,
            ...notes,
          ]
        : []),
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

  function showBrief() {
    setBriefOpen(true);
    window.requestAnimationFrame(() =>
      briefRef.current?.scrollIntoView({ block: "start", behavior: reduce ? "instant" : "smooth" }),
    );
  }

  /* ── The recommendation, as a ticket ── */
  const ticket = offer ? (
    <motion.div
      key={(top?.mission.slug ?? "") + offer.id}
      className={s.ticket}
      initial={reduce ? false : { opacity: 0, y: 26, rotate: -1.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.55, ease }}
    >
      <div className={s.ticketMain}>
        <p className={s.ticketLabel}>Suggested starting point</p>
        <p className={s.ticketName}>{offer.name}</p>
        {top ? <p className={s.ticketMission}>{top.mission.name}</p> : null}
        <p className={s.ticketPrice}>
          {deal ? (
            <>
              <s>
                <span className="bp-sr">Published price </span>
                {deal.original}
              </s>
              <b>
                <span className="bp-sr">Launch offer price </span>
                {deal.offer}
              </b>
              <span className={s.ticketOffer}>Launch offer until {offerEndLabel()}</span>
            </>
          ) : (
            <b>{offer.price}</b>
          )}
        </p>
        <p className={s.ticketFacts}>{plan ? plan.duration : offer.meter}</p>
      </div>
      <div className={s.ticketStub}>
        {proof ? (
          <Link href={`/work/${proof.id}`} className={s.ticketCover}>
            <span className={s.ticketArt}>
              <ProjectIllustration project={proof} />
            </span>
            <span className={s.ticketCoverText}>
              <small>{proof.status === "study" ? "Studio study" : projectStatusLabel[proof.status]}</small>
              <b>{proof.name}</b>
            </span>
          </Link>
        ) : null}
        {people.length ? (
          <ul className={s.ticketPeople} aria-label="Relevant specialists">
            {people.map((person) => (
              <li key={person.id}>
                <Link href={`/team/${person.id}`} title={`${person.name}, ${person.role}`}>
                  <Portrait person={person} sizes="56px" className={s.face} />
                  <span>{person.name.split(" ")[0]}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </motion.div>
  ) : null;

  /* ── Sent: only ever reached after the real request succeeded ── */
  if (submission) {
    const localOnly = submission.stored === "local" && !submission.emailed;
    return (
      <div ref={stageRef} className={s.stage} data-s3-stage>
        <div className={s.sent} role="status">
          <span className={s.sentMark} aria-hidden="true">
            <Icon name="check" size={44} />
          </span>
          <h1 className={s.question}>
            {localOnly ? "Email the studio to finish." : "Thanks for sharing your brief."}
          </h1>
          <p className={s.sentBody}>
            {localOnly
              ? "We could only save a local copy. Download it and send it to the address below so an engineer can review it."
              : "An engineer reviews new briefs and usually replies within one business day."}
          </p>
          <dl className={s.sentFacts}>
            <div>
              <dt>Reference</dt>
              <dd className={s.mono}>{submission.id}</dd>
            </div>
            <div>
              <dt>Where it is stored</dt>
              <dd>
                {submission.stored === "database"
                  ? "Studio database"
                  : submission.stored === "local"
                    ? "Local copy"
                    : "Previously saved"}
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
          <div className={s.sentActions}>
            <button type="button" onClick={downloadBrief} className="bp-btn bp-btn-pulse">
              <Icon name="download" size={18} /> Save my brief
            </button>
            <a href={callHref} className="bp-btn bp-btn-quiet">
              <Icon name="call" size={18} /> Book a call
            </a>
            <button type="button" onClick={restart} className={s.textBtn}>
              Start again
            </button>
          </div>
          <p className={s.fine}>
            Write to <a href={`mailto:${brand.contact.email}`}>{brand.contact.email}</a> and quote the
            reference above.
          </p>
        </div>
      </div>
    );
  }

  const meta = step === "review" ? null : stepMeta[step];
  const focusHeading = moved;
  const hint = (n: number) =>
    n < 9 ? (
      <kbd className={s.key} aria-hidden="true">
        {n + 1}
      </kbd>
    ) : null;

  return (
    <div ref={stageRef} className={s.stage} data-s3-stage data-step={step}>
      {/* ── Where you came from, how little is left, the way out to a call ── */}
      <header className={s.bar}>
        {referral ? (
          <p className={s.context}>
            {contextArt ? <span className={s.contextArt}>{contextArt}</span> : null}
            <span>
              <small>Starting from</small>
              <b>{referral.referral}</b>
            </span>
          </p>
        ) : (
          <p className={s.context}>
            <span>
              <b>Start a project</b>
            </span>
          </p>
        )}

        <div className={s.progress}>
          <p className={s.progressText} aria-live="polite">
            <b>{step === "review" ? "Review" : `0${stepIndex + 1} / 0${REVIEW}`}</b>
            <span>{meta?.kicker ?? "Send your brief"}</span>
          </p>
          <ol className={s.dots} aria-label="Progress">
            {STEP_IDS.map((id, index) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  aria-current={index === stepIndex ? "step" : undefined}
                  aria-label={`Question ${index + 1}: ${stepMeta[id].kicker}${lines[index].value ? ", answered" : ""}`}
                  data-on={index === stepIndex || undefined}
                  data-done={Boolean(lines[index].value) || undefined}
                >
                  <i />
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => {
                  if (canReview) goTo(REVIEW);
                  else {
                    goTo(0);
                    setTouched(true);
                  }
                }}
                aria-current={step === "review" ? "step" : undefined}
                aria-label="Review and send"
                data-on={step === "review" || undefined}
                data-end
              >
                <i />
              </button>
            </li>
          </ol>
        </div>

        <a href={callHref} className={s.call}>
          <Icon name="call" size={18} />
          <span>Book a call</span>
        </a>
      </header>

      <div className={s.grid}>
        {/* ── The question ── */}
        <div>
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={step}

              custom={dir}
              variants={{
                enter: (d: number) => (reduce ? { opacity: 1, x: 0 } : { opacity: 0, x: 56 * d }),
                show: { opacity: 1, x: 0 },
                leave: (d: number) => (reduce ? { opacity: 1, x: 0 } : { opacity: 0, x: -40 * d }),
              }}
              initial="enter"
              animate="show"
              exit="leave"
              transition={{ duration: reduce ? 0 : 0.32, ease }}
            >
              {meta ? (
                <>
                  <Question id="s3-question" focus={focusHeading}>
                    {meta.question}
                  </Question>
                  <p className={s.hint} id="s3-hint">
                    {preset && step === "goal" ? (
                      <>
                        We’ve filled in <Link href={`/missions/${preset.mission ?? ""}`}>{preset.label}</Link>{" "}
                        for you. You can change it below.
                      </>
                    ) : (
                      meta.hint
                    )}
                  </p>
                </>
              ) : null}

              {step === "goal" ? (
                <form
                  className={s.answer}
                  onSubmit={(event) => {
                    event.preventDefault();
                    next();
                  }}
                >
                  <div className={s.tiles} role="radiogroup" aria-labelledby="s3-question">
                    {goals.map((goal, index) => (
                      <label
                        key={goal.id}
                        className={s.tile}
                        onPointerDown={() => {
                          pointer.current = true;
                        }}
                      >
                        <input
                          type="radio"
                          name="goal"
                          checked={answers.goalId === goal.id}
                          onChange={() => pickGoal(goal.id, false)}
                          onClick={() => {
                            if (pointer.current) pickGoal(goal.id, true);
                            pointer.current = false;
                          }}
                        />
                        <span className={s.tileIcon}>
                          <Icon name={goal.id} />
                        </span>
                        <span className={s.tileLabel}>{goal.label}</span>
                        {hint(index)}
                      </label>
                    ))}
                  </div>
                  <label className={s.write}>
                    <span className="bp-sr">Or describe your project in one sentence</span>
                    <svg
                      aria-hidden="true"
                      width="21"
                      height="21"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    >
                      <path d="M4 15 17 2l5 5L9 20l-6 1 1-6ZM4 15l5 5M14 5l5 5" />
                    </svg>
                    <input
                      type="text"
                      value={goalDraft}
                      onChange={(event) => {
                        const value = event.target.value;
                        setGoalDraft(value);
                        const hit = goals.find(
                          (goal) => goal.label.toLowerCase() === value.trim().toLowerCase(),
                        );
                        setAnswers((prev) => ({
                          ...prev,
                          goalText: value.trim(),
                          goalId: hit ? hit.id : null,
                        }));
                        setTouched(false);
                      }}
                      placeholder="Or describe your project…"
                      aria-invalid={touched && goalDraft.trim().length === 0}
                      aria-describedby={touched ? "s3-error" : "s3-hint"}
                      enterKeyHint="next"
                    />
                  </label>
                  {touched && goalDraft.trim().length === 0 ? (
                    <p className={s.error} role="alert" id="s3-error">
                      Write a line, or pick one of the starting points.
                    </p>
                  ) : null}
                </form>
              ) : null}

              {step === "stage" ? (
                <div className={s.answer}>
                  <div className={s.tiles} role="radiogroup" aria-labelledby="s3-question">
                    {stages.map((option, index) => (
                      <label
                        key={option.id}
                        className={`${s.tile} ${s.tileTall}`}
                        onPointerDown={() => {
                          pointer.current = true;
                        }}
                      >
                        <input
                          type="radio"
                          name="stage"
                          checked={answers.stage === option.id}
                          onChange={() => set("stage", option.id as StageId)}
                          onClick={() => {
                            if (pointer.current) {
                              set("stage", option.id);
                              soon();
                            }
                            pointer.current = false;
                          }}
                        />
                        <span className={s.tileIcon}>
                          <Icon name={option.id} />
                        </span>
                        <span className={s.tileLabel}>
                          {option.label}
                          <small>{option.detail}</small>
                        </span>
                        {hint(index)}
                      </label>
                    ))}
                  </div>
                  {touched && answers.stage === null ? (
                    <p className={s.error} role="alert">
                      Pick the closest one. You can change it later.
                    </p>
                  ) : null}
                </div>
              ) : null}

              {step === "conditions" ? (
                <div className={s.answer}>
                  <div className={s.tabs} role="group" aria-label="Kinds of issue">
                    {conditionGroups.map((name) => {
                      const count = conditions.filter(
                        (item) => item.group === name && answers.conditions.includes(item.id),
                      ).length;
                      return (
                        <button
                          key={name}
                          type="button"
                          aria-pressed={group === name}
                          onClick={() => setGroup(name)}
                          className={s.tab}
                        >
                          <Icon name={name} size={18} />
                          {name}
                          {count ? <b>{count}</b> : null}
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    {conditionGroups.map((name) => (
                      <fieldset key={name} className={s.group} data-active={group === name || undefined}>
                        <legend>
                          <Icon name={name} size={18} />
                          {name}
                        </legend>
                        {conditions
                          .filter((item) => item.group === name)
                          .map((item, inGroup) => (
                            <label key={item.id} className={`${s.tile} ${s.tileCheck}`}>
                              <input
                                type="checkbox"
                                checked={answers.conditions.includes(item.id)}
                                onChange={() => toggleCondition(item.id)}
                              />
                              <span className={s.box} aria-hidden="true">
                                <Icon name="check" size={16} />
                              </span>
                              <span className={s.tileLabel}>{item.label}</span>
                              {hint(inGroup)}
                            </label>
                          ))}
                      </fieldset>
                    ))}
                  </div>
                  <p className={s.count} aria-live="polite">
                    {answers.conditions.length === 0
                      ? "No issues selected. We’ll use your project stage."
                      : `${answers.conditions.length} picked.`}
                  </p>
                </div>
              ) : null}

              {step === "constraints" ? (
                <fieldset className={`${s.answer} ${s.plainSet}`}>
                  <legend className="bp-sr">{stepMeta.constraints.question}</legend>
                  <div className={s.tiles}>
                    {constraints.map((item, index) => (
                      <label key={item.id} className={`${s.tile} ${s.tileCheck}`}>
                        <input
                          type="checkbox"
                          checked={answers.constraints.includes(item.id)}
                          onChange={() => toggleConstraint(item.id)}
                        />
                        <span className={s.box} aria-hidden="true">
                          <Icon name="check" size={16} />
                        </span>
                        <span className={s.tileLabel}>{item.label}</span>
                        {hint(index)}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              {step === "timing" || step === "budget" ? (
                <div className={s.answer}>
                  <div className={s.tiles} role="radiogroup" aria-labelledby="s3-question">
                    {(step === "timing" ? timings : budgets).map((option, index) => (
                      <label
                        key={option}
                        className={s.tile}
                        onPointerDown={() => {
                          pointer.current = true;
                        }}
                      >
                        <input
                          type="radio"
                          name={step}
                          checked={(step === "timing" ? answers.timing : answers.budget) === option}
                          onChange={() => set(step, option)}
                          onClick={() => {
                            if (pointer.current) {
                              set(step, option);
                              soon();
                            }
                            pointer.current = false;
                          }}
                        />
                        <span className={s.tileIcon}>
                          <Icon name={step === "timing" ? option : `budget-${index}`} />
                        </span>
                        <span className={s.tileLabel}>{option}</span>
                        {hint(index)}
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              {step === "review" ? (
                <form
                  className={s.send}
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                  }}
                >
                  <Question id="s3-question" focus={focusHeading}>
                    Where should we reply?
                  </Question>
                  <p className={s.hint}>
                    An engineer will read your brief and usually reply within one business day. There’s no
                    charge for the first reply.
                  </p>
                  <input
                    type="text"
                    name="website"
                    value={honeypot}
                    onChange={(event) => setHoneypot(event.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className={s.trap}
                  />
                  <div className={s.fields}>
                    <label className={s.field}>
                      <span>Name</span>
                      <input
                        type="text"
                        value={contact.name}
                        onChange={(event) => setContact((prev) => ({ ...prev, name: event.target.value }))}
                        placeholder="Full name"
                        required
                        autoComplete="name"
                        aria-invalid={Boolean(error) && !contact.name.trim()}
                      />
                    </label>
                    <label className={s.field}>
                      <span>Email</span>
                      <input
                        type="email"
                        value={contact.email}
                        onChange={(event) => setContact((prev) => ({ ...prev, email: event.target.value }))}
                        placeholder="you@company.com"
                        required
                        autoComplete="email"
                        inputMode="email"
                        aria-invalid={Boolean(error) && !contact.email.trim()}
                      />
                    </label>
                  </div>
                  <label className={`${s.tile} ${s.tileCheck} ${s.consent}`}>
                    <input
                      type="checkbox"
                      checked={contact.consent}
                      onChange={(event) => setContact((prev) => ({ ...prev, consent: event.target.checked }))}
                      aria-invalid={Boolean(error) && !contact.consent}
                    />
                    <span className={s.box} aria-hidden="true">
                      <Icon name="check" size={16} />
                    </span>
                    <span className={s.tileLabel}>
                      I agree that Breakthrough Pulse may store this brief and reply to this address. I can
                      ask for it to be deleted at any time.
                    </span>
                  </label>
                  {error ? (
                    <p className={s.error} role="alert">
                      {error}{" "}
                      <a href={`mailto:${brand.contact.email}`}>Write to {brand.contact.email} instead</a>.
                    </p>
                  ) : null}
                  <div className={`${s.nav} ${s.navSend}`}>
                    <button type="button" onClick={back} className={`bp-btn bp-btn-quiet ${s.backBtn}`}>
                      <Icon name="back" size={18} />
                      <span>Edit my answers</span>
                    </button>
                    <button type="submit" disabled={submitting} className={`bp-btn bp-btn-pulse ${s.go}`}>
                      {submitting ? "Sending…" : "Send my brief"}
                      {!submitting ? (
                        <span className="bp-btn-arrow" aria-hidden="true">
                          →
                        </span>
                      ) : null}
                    </button>
                  </div>
                  <p className={s.fine}>
                    We use your contact details only to reply to this enquiry. Keep credentials and
                    confidential information out of your brief.
                  </p>
                </form>
              ) : null}
            </motion.div>
          </AnimatePresence>

          {step !== "review" ? (
            <div className={s.foot}>
              <div className={s.nav}>
                {offer ? (
                  <button type="button" onClick={showBrief} className={s.peek}>
                    <Icon name="doc" size={18} />
                    <span>
                      {offer.name} · <b>{deal ? deal.offer : offer.price}</b>
                    </span>
                    <i aria-hidden="true">↓</i>
                  </button>
                ) : null}
                {stepIndex > 0 ? (
                  <button
                    type="button"
                    onClick={back}
                    className={`bp-btn bp-btn-quiet ${s.backBtn}`}
                    aria-keyshortcuts="Backspace"
                  >
                    <Icon name="back" size={18} />
                    <span>Back</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={next}
                  className={`bp-btn bp-btn-pulse ${s.go}`}
                  aria-keyshortcuts="Enter"
                >
                  {stepIndex < REVIEW - 1 ? "Continue" : "See my brief"}
                  <span className="bp-btn-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
                <p className={s.keys} aria-hidden="true">
                  <kbd>1</kbd>–
                  <kbd>
                    {Math.min(
                      9,
                      step === "goal"
                        ? goals.length
                        : step === "stage"
                          ? stages.length
                          : step === "conditions"
                            ? conditions.filter((item) => item.group === group).length
                            : step === "constraints"
                              ? constraints.length
                              : step === "timing"
                                ? timings.length
                                : budgets.length,
                    )}
                  </kbd>{" "}
                  choose
                  <kbd>Enter</kbd> continue
                  {stepIndex > 0 ? (
                    <>
                      <kbd>⌫</kbd> back
                    </>
                  ) : null}
                </p>
              </div>
              <span className={s.navEnd}>
                {canReview && stepIndex < REVIEW - 1 ? (
                  <button type="button" onClick={() => goTo(REVIEW)} className={s.textBtn}>
                    Skip to my brief
                  </button>
                ) : null}
                {answeredCount > 0 ? (
                  <button type="button" onClick={restart} className={s.textBtn}>
                    Start over
                  </button>
                ) : null}
              </span>
            </div>
          ) : null}
        </div>

        {/* ── The living brief ── */}
        <aside
          ref={briefRef}
          id="brief"
          className={s.brief}
          aria-label="Your project brief so far"
          data-open={briefOpen || step === "review" || undefined}
        >
          <div className={s.clamp} aria-hidden="true">
            <i />
          </div>
          <div className={s.paper}>
            <div className={s.letterhead} aria-hidden="true">
              <Logo />
              bpulse
              <span>Draft</span>
            </div>
            <div className={s.paperHead}>
              <p className={s.paperTitle}>
                <b>Project brief</b>
              </p>
              <span className={s.paperCount}>
                {answeredCount} / {REVIEW}
              </span>
              {canReview ? (
                <button type="button" onClick={downloadBrief} className={s.save} title="Save my brief">
                  <Icon name="download" size={18} />
                  <span>Save my brief</span>
                </button>
              ) : null}
              {step !== "review" ? (
                <button
                  type="button"
                  className={s.fold}
                  aria-expanded={briefOpen}
                  aria-controls="s3-brief-lines"
                  onClick={() => setBriefOpen((open) => !open)}
                >
                  <span className="bp-sr">Your answers</span>
                  <i aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className={s.paperBody} id="s3-brief-lines">
              <dl>
                {lines.map((line) => (
                  <div
                    key={line.label}
                    className={s.line}
                    data-current={line.step === stepIndex || undefined}
                  >
                    <dt>{line.label}</dt>
                    <dd>
                      <button
                        type="button"
                        title={`Edit ${line.label.toLowerCase()}`}
                        onClick={() => goTo(line.step)}
                        aria-label={`${line.label}: ${line.value ?? "not answered"}. Edit`}
                      >
                        {line.value ? (
                          <motion.span
                            key={line.value}
                            className={s.written}
                            initial={reduce ? false : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, ease }}
                          >
                            {line.value}
                          </motion.span>
                        ) : (
                          <span className={s.blank} aria-hidden="true">
                            {line.step === stepIndex ? (
                              <i className={s.caret} />
                            ) : step === "review" ? (
                              "Add"
                            ) : null}
                          </span>
                        )}
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>

              <div aria-live="polite">
                {ticket ?? (
                  <p className={s.waiting}>
                    <svg
                      viewBox="0 0 36 36"
                      width="33"
                      height="33"
                      aria-hidden="true"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <path d="M7 3Q-1 26 31 21M23 14l9 7-8 8" />
                    </svg>
                    {result.emptyReason ?? "Choose a goal or stage to see how we’d start and what it costs."}
                  </p>
                )}
              </div>

              {step === "review" && top && plan ? (
                <details className={s.plan}>
                  <summary>
                    <span>The full plan</span>
                    <i aria-hidden="true" />
                  </summary>
                  <div className={s.planBody}>
                    <section>
                      <h2>Why this one</h2>
                      <ul className={s.ticks}>
                        {top.reasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    </section>
                    <section>
                      <h2>Preliminary approach</h2>
                      <ol className={s.steps}>
                        {plan.deliverables.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ol>
                    </section>
                    <section>
                      <h2>How you know it worked</h2>
                      <ul className={s.ticks}>
                        {plan.acceptance.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </section>
                    <section>
                      <h2>Scope assumptions</h2>
                      <ul className={s.plainList}>
                        {plan.prerequisites.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </section>
                    <section>
                      <h2>What this brief does not know</h2>
                      <p>{plan.unknowns}</p>
                      {notes.length ? (
                        <ul className={s.warnings}>
                          {notes.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      ) : null}
                    </section>
                    <p>
                      We confirm who can join before you commit. Independent collaborators participate by
                      agreement.
                    </p>
                  </div>
                </details>
              ) : null}

              {step === "review" && !offer ? (
                <p className={s.fine}>
                  Your brief needs an individual review before we can recommend an engagement. Send it to the
                  studio for a free written response.
                </p>
              ) : null}

              {offer ? (
                <p className={s.fine}>
                  An engineer confirms scope, availability and pricing before work starts.{" "}
                  <Link href={offer.href + query}>See offer</Link>
                  {proof?.status === "study" &&
                    " We built the linked example in the studio to illustrate this approach."}
                </p>
              ) : null}
            </div>
          </div>
          <div aria-hidden="true" className={s.pencil}>
            <i />
          </div>
        </aside>
      </div>
    </div>
  );
}
