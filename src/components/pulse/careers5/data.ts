import { crewCommitments, crewGates } from "@/content/process";
import { specialists } from "@/content/specialists";

export type { Role } from "@/lib/careers/roles";

export type Row = { label: string; value: string };

export type Step = {
  id: string;
  /** "Apply" or "Gate 0". */
  tag: string;
  /** Short label in the process navigation. */
  short: string;
  title: string;
  /** One line under the title in the stepper. */
  proves: string;
  happens: string;
  you: string;
  hear: string;
  /** Summary for the active step. */
  rows: Row[];
};

const gate = (n: number) => crewGates[n];

export const steps: Step[] = [
  {
    id: "apply",
    tag: "Apply",
    short: "Application",
    title: "The application",
    proves: "No account and no fee.",
    happens: "Choose a role and give us your name and email. You can include a link to your work.",
    you: "Tell us what you would bring to the role. A specific problem you’ve solved makes a good example.",
    hear: "We’ll email you a private link. Check your application there for a diagnostic invitation.",
    rows: [
      { label: "Role", value: "Your choice" },
      { label: "Your details", value: "Name and email" },
      { label: "In your words", value: "What you would bring" },
    ],
  },
  {
    id: "gate-0",
    tag: "Gate 0",
    short: "Diagnostic",
    title: gate(0).title,
    proves: "Can you explain a failure and show where the evidence stops?",
    happens: "We give you a broken repository, logs and a short brief.",
    you: "Start the 48-hour window when you’re ready. Write three to five findings with evidence, an estimate and the limits of your assessment.",
    hear: "Your report stays in review until a person has read it.",
    rows: [
      { label: "Window", value: "48 hours" },
      { label: "You receive", value: "A broken repo, logs, a brief" },
      { label: "You write", value: "A condition report" },
    ],
  },
  {
    id: "gate-1",
    tag: "Gate 1",
    short: "Interview",
    title: gate(1).title,
    proves: "We want to hear your reasoning, including what you’d check next.",
    happens: "A senior engineer runs a 90-minute interview using the same rubric for everyone.",
    you: "Work through a problem with a senior engineer.",
    hear: "The outcome is added to your status timeline.",
    rows: [
      { label: "With", value: "A senior engineer" },
      { label: "Rubric", value: "The same for everyone" },
      { label: "Length", value: "About 90 minutes" },
    ],
  },
  {
    id: "gate-2",
    tag: "Gate 2",
    short: "Paid sample",
    title: gate(2).title,
    proves: "This is a small piece of the kind of work we ship.",
    happens: "We agree on the scope and fee before the sample starts.",
    you: "Build the agreed change from a sanitized brief and explain how you tested it.",
    hear: "We pay for the sample regardless of the hiring decision.",
    rows: [
      { label: "Scope", value: "Real project work" },
      { label: "Paid", value: "Yes, either way" },
      { label: "Fee to you", value: "None, at any stage" },
    ],
  },
  {
    id: "gate-3",
    tag: "Gate 3",
    short: "Blind review",
    title: gate(3).title,
    proves: "Two reviewers assess your work without seeing your name.",
    happens: "The reviewers assess the sample independently. Both must agree to pass it.",
    you: "There’s nothing to prepare for this stage.",
    hear: "The outcome is added to your status timeline.",
    rows: [
      { label: "First peer", value: "Reviews alone" },
      { label: "Second peer", value: "Reviews alone" },
      { label: "To pass", value: "Both must agree" },
    ],
  },
  {
    id: "gate-4",
    tag: "Gate 4",
    short: "Ninety days",
    title: gate(4).title,
    proves: "You’ll work under senior supervision for 90 days.",
    happens: "A senior engineer oversees your work on a live client project.",
    you: "Before starting, agree on compensation, employment or contract status, scope and review workload in writing.",
    hear: "Client-facing responsibilities can begin only after this gate.",
    rows: [
      { label: "Work", value: "A live client project" },
      { label: "Supervision", value: "Senior, ninety days" },
      { label: "Client-facing", value: "Only after this gate" },
    ],
  },
];

const gateCount = crewGates.length;

export const heroFacts = [
  { value: String(gateCount), label: "gates for everyone" },
  { value: "48 hours", label: "written diagnostic" },
  { value: "Paid", label: "work sample" },
  { value: "No fee", label: "at any stage" },
] as const;

export const workFacts = [
  {
    id: "scope",
    title: "We agree on scope before writing code.",
    body: "The client signs a versioned brief. If the scope changes, we agree on the new price and record the change before building it.",
  },
  {
    id: "build",
    title: "The people who scope it ship it.",
    body: "Each finding has an owner and a date. We track what is open, what is fixed and what we’ve agreed to defer.",
  },
  {
    id: "handover",
    title: "The next engineer gets a written handover.",
    body: "We leave a runbook, walk the client through it, transfer credentials and revoke our access.",
  },
  {
    id: "review",
    title: "We review shipped work every quarter.",
    body: "The discussion starts with what you delivered. A release, its tests and the handover show how you made decisions and how the work held up.",
  },
] as const;

export const commitments = crewCommitments;

/** Said on the live page beside the form. */
export const submitNote =
  "Tell us about something you’ve built or fixed. We’ll email a private link so you can check your application.";

export const team = specialists;
