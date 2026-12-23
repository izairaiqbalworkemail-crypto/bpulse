import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import type { NextStep } from "./homePaths";
import type { StartEnquiry } from "./useHomePath";
import s from "./Landing.module.css";

const stages = [
  [
    "Review",
    "Start with a few sentences",
    "Tell us who you’re building for and what’s in the way. An engineer will write back with a first recommendation and a question worth answering.",
  ],
  [
    "Scope",
    "Agree on the first milestone",
    "You decide whether to go ahead. We write down what we’ll deliver, what can wait, how much it costs and how you’ll check the result.",
  ],
  [
    "Delivery",
    "Work you can inspect",
    "Review the result with the engineer. Try the feature or walk through the findings and see what still needs attention.",
  ],
  [
    "Acceptance",
    "Try it for yourself",
    "Compare each result with the agreed criteria. Record what passes and what needs another look before sign-off.",
  ],
  [
    "Handover",
    "Everything your team needs",
    "Keep the work, the reasoning and a practical guide to the next change. We walk through it with the person taking over.",
  ],
] as const;
const labels = [
  ["First finding", "Open question"],
  ["Included", "Outside this scope"],
  ["Ready for review", "Try this"],
  ["Acceptance check", "Expected result"],
  ["You keep", "Next step"],
];
type Pair = [string, string];
type Sample = { title: string; pages: [Pair, Pair, Pair, Pair, Pair] };
const samples: Record<string, Sample> = {
  "new-product": {
    title: "Appointment booking",
    pages: [
      [
        "Start with one calendar and a confirmed reservation.",
        "What happens if two customers choose the same time?",
      ],
      [
        "A customer can find a free slot, reserve it and receive confirmation.",
        "Payments, reminders and repeat bookings.",
      ],
      [
        "A working reservation flow with a shareable test link.",
        "Open the same slot in two windows and confirm in both.",
      ],
      [
        "Two customers request the last slot.",
        "One gets a confirmation. The other sees the next available time.",
      ],
      [
        "Source code, release instructions and a test for double bookings.",
        "Add a second calendar using the included setup guide.",
      ],
    ],
  },
  existing: {
    title: "Checkout review",
    pages: [
      [
        "Check the point between reserving stock and taking payment.",
        "Can the payment provider repeat an event after a timeout?",
      ],
      [
        "Review order creation, payment retries and stock updates.",
        "Changes to production code.",
      ],
      [
        "A report showing where duplicate orders can occur.",
        "Follow a repeated payment event through the marked code paths.",
      ],
      [
        "Can your team reproduce the failure from the report?",
        "The test shows the duplicate order and links it to a missing check.",
      ],
      [
        "A prioritised repair plan, test inputs and a release checklist.",
        "Assign the first fix and agree a repeatable test before release.",
      ],
    ],
  },
  ai: {
    title: "Support triage",
    pages: [
      [
        "Start with suggested categories that an agent can correct.",
        "Which tickets should always go straight to a person?",
      ],
      [
        "Suggest a category, record corrections and flag uncertain requests.",
        "Automatic replies and account changes.",
      ],
      [
        "A queue with category suggestions and an option to override them.",
        "Submit a ticket that mixes a billing question with a cancellation.",
      ],
      [
        "The model cannot choose between two categories.",
        "The ticket stays open for a person. No reply is sent.",
      ],
      [
        "Feature code, evaluation examples and instructions to disable suggestions.",
        "Review the first set of corrections with the support lead.",
      ],
    ],
  },
  systems: {
    title: "Provider integration",
    pages: [
      [
        "Map the fields both providers use to identify a customer.",
        "Can either provider change an identifier?",
      ],
      [
        "A design for matching records and a list of required permissions.",
        "Implementation and live data transfer.",
      ],
      [
        "A field map with a proposed rule for unmatched customers.",
        "Follow a sample request that has no matching identifier.",
      ],
      [
        "A record arrives without an identifier.",
        "The design routes it to review without overwriting a customer.",
      ],
      [
        "The field map, access checklist and an estimate for the first build.",
        "Confirm access with each provider before implementation.",
      ],
    ],
  },
  run: {
    title: "Release monitoring",
    pages: [
      [
        "Watch the first successful order after each release.",
        "Who can roll back a change if checkout fails?",
      ],
      [
        "A checkout monitor, alert routing and a rollback guide.",
        "Redesigning the checkout.",
      ],
      [
        "An alert preview and a guide for the on-call engineer.",
        "Run the failure check against a test environment.",
      ],
      [
        "The test checkout stops responding.",
        "The on-call engineer receives the alert with recovery instructions.",
      ],
      [
        "Monitor settings, alert history and a recovery guide.",
        "Confirm the next release window with the support contact.",
      ],
    ],
  },
};

export function Path({
  path,
  onStart,
}: {
  path: NextStep;
  onStart: StartEnquiry;
}) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [stage, title, details] = stages[index];
  const sample = samples[path.need.id];
  return (
    <section
      id="process"
      aria-labelledby="bp-process-title"
      className={s.section}
    >
      <div className="bp-shell">
        <header className={s.heading}>
          <div className={s.sectionIntro}>
            <h2 id="bp-process-title" className={s.title}>
              How we work<span>.</span>
            </h2>
            <p>Follow a sample project from your first email to handover.</p>
          </div>
          <Link className={s.textLink} href="/demo">Explore the client workspace <span aria-hidden>↗</span></Link>
        </header>
        <div className={s.steps} role="group" aria-label="Engagement stages">
          {stages.map(([label], i) => (
            <button
              key={label}
              type="button"
              aria-pressed={index === i}
              aria-controls="bp-document"
              onClick={() => setIndex(i)}
            >
              <span>0{i + 1}</span>
              {label}
              {index === i && (
                <motion.i
                  aria-hidden
                  layoutId={reduce ? undefined : "demo-stage"}
                  transition={{ type: "spring", bounce: 0, duration: 0.44 }}
                />
              )}
            </button>
          ))}
        </div>
        <div id="bp-document" className={s.demo} aria-live="polite">
          <div className={s.explanation}>
            <h3>{title}</h3>
            <p>{details}</p>
            <div className={s.actions}>
              <button className="bp-btn bp-btn-pulse" type="button" onClick={() => onStart()}>
                Get a free review <span aria-hidden>→</span>
              </button>
              <button className={s.textLink} type="button" onClick={() => setIndex((index + 1) % stages.length)}>
                {index < stages.length-1 ? "Next · " + stages[index + 1][0] : "Back to review"} <span aria-hidden>{index < stages.length-1 ? "→" : "↺"}</span>
              </button>
            </div>
          </div>
          <article className={s.page} key={stage + sample.title}>
            <div>
              <span>Sample · {stage}</span>
              <span>0{index + 1} / 05</span>
            </div>
            <h4>{sample.title}</h4>
            <dl>
              {sample.pages[index].map((line, i) => (
                <div key={line}>
                  <dt>{labels[index][i]}</dt>
                  <dd>{line}</dd>
                </div>
              ))}
            </dl>
          </article>
        </div>
      </div>
    </section>
  );
}
