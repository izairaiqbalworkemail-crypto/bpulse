import { closeStages, crewCommitments, crewGates, standingReview } from "@/content/process";
import { specialists } from "@/content/specialists";

/*
  Careers 5. Everything here is read from the published process and from what
  the application code really does: the apply route issues a private status
  link, the diagnostic is a written report in a timed window, and each gate's
  outcome is added to the candidate's status timeline. Nothing is invented.
*/

export type Role = {
  id: string;
  title: string;
  pod: string;
  status: string;
  location: string;
  band: string;
  summary: string;
};

export type Row = { label: string; value: string };

export type Step = {
  id: string;
  /** "Apply" or "Gate 0". */
  tag: string;
  /** Two words for the path in the hero. */
  short: string;
  title: string;
  /** One line under the title in the stepper. */
  proves: string;
  happens: string;
  you: string;
  hear: string;
  /** The small sample panel in the hero. */
  rows: Row[];
  foot: string;
  chip: string;
};

const gate = (n: number) => crewGates[n];

export const steps: Step[] = [
  {
    id: "apply",
    tag: "Apply",
    short: "Application",
    title: "The application",
    proves: "Four fields, no account and no fee.",
    happens: "You choose an open role and send your name, your email, a link and what you would bring.",
    you: "Fill in the form on this page.",
    hear: "A private status link at once. Your Gate 0 brief by email within one business day.",
    rows: [
      { label: "Role", value: "One open role" },
      { label: "Your details", value: "Name, email, a link" },
      { label: "In your words", value: "What you would bring" },
    ],
    foot: "A private status link, at once.",
    chip: "Filed",
  },
  {
    id: "gate-0",
    tag: "Gate 0",
    short: "Diagnostic",
    title: gate(0).title,
    proves: gate(0).proves,
    happens: gate(0).mechanism,
    you: "Write your read, three findings with evidence, what it would take, and the limits.",
    hear: "Your status link reads “Awaiting diagnostic review” until a reviewer has scored it.",
    rows: [
      { label: "Window", value: "48 hours" },
      { label: "You receive", value: "A broken repo, logs, a brief" },
      { label: "You write", value: "A condition report" },
    ],
    foot: "Limits are required.",
    chip: "Written",
  },
  {
    id: "gate-1",
    tag: "Gate 1",
    short: "Interview",
    title: gate(1).title,
    proves: gate(1).proves,
    happens: gate(1).mechanism,
    you: "Work through a problem with a senior engineer.",
    hear: "The outcome is added to your status timeline.",
    rows: [
      { label: "With", value: "A senior engineer" },
      { label: "Rubric", value: "The same for everyone" },
      { label: "Length", value: "About 90 minutes" },
    ],
    foot: "Within one week.",
    chip: "Same rubric",
  },
  {
    id: "gate-2",
    tag: "Gate 2",
    short: "Paid sample",
    title: gate(2).title,
    proves: gate(2).proves,
    happens: gate(2).mechanism,
    you: "Ship a slice of real project work.",
    hear: "You are paid whether or not you join.",
    rows: [
      { label: "Scope", value: "Real project work" },
      { label: "Paid", value: "Yes, either way" },
      { label: "Fee to you", value: "None, at any stage" },
    ],
    foot: "You keep the money either way.",
    chip: "Paid",
  },
  {
    id: "gate-3",
    tag: "Gate 3",
    short: "Blind review",
    title: gate(3).title,
    proves: gate(3).proves,
    happens: gate(3).mechanism,
    you: "Nothing. Your sample is read without you in the room.",
    hear: "The outcome is added to your status timeline.",
    rows: [
      { label: "First peer", value: "Reviews alone" },
      { label: "Second peer", value: "Reviews alone" },
      { label: "To pass", value: "Both must agree" },
    ],
    foot: "A single yes is not a pass.",
    chip: "Blind",
  },
  {
    id: "gate-4",
    tag: "Gate 4",
    short: "Ninety days",
    title: gate(4).title,
    proves: gate(4).proves,
    happens: gate(4).mechanism,
    you: "Work on a live client project under a senior engineer.",
    hear: "After this gate you take a named role on client projects.",
    rows: [
      { label: "Work", value: "A live client project" },
      { label: "Supervision", value: "Senior, ninety days" },
      { label: "Client-facing", value: "Only after this gate" },
    ],
    foot: "No exceptions for urgency.",
    chip: "Supervised",
  },
];

export const gateCount = crewGates.length;

export const heroFacts = [
  { value: String(gateCount), label: "gates for everyone", href: "#process" },
  { value: "48 hours", label: "written diagnostic", href: "#process" },
  { value: "Paid", label: "work sample", href: "#process" },
  { value: "No fee", label: "at any stage", href: "#process" },
] as const;

const stage = (id: string) => closeStages.find((item) => item.id === id)?.happens ?? "";
/** The first `n` sentences of a published line. */
const lead = (text: string, n: number) => text.split(/(?<=\.)\s+/).slice(0, n).join(" ");

export const workFacts = [
  { id: "scope", when: "Before code", title: "Scope is signed first", body: lead(stage("scope"), 2) },
  { id: "build", when: "During the build", title: "The people who scope it ship it", body: lead(stage("build"), 2).split(/(?<=\.)\s+/)[1] ?? "" },
  { id: "handover", when: "At the end", title: "Handover is written down", body: lead(stage("handover"), 2) },
  { id: "review", when: "Every quarter", title: "Reviewed on delivered work", body: standingReview },
] as const;

export const commitments = crewCommitments;

/** Said on the live page beside the form. */
export const submitNote =
  "On submit: you get a private status link and your Gate 0 brief within one business day.";

export const team = specialists;
export const TEAM_FIRST = 4;
