"use client";

import { useState } from "react";
import { ClipdeskMark, RelayMark } from "./identity";

const examples = {
  relay: [
    [
      "New enquiry",
      "A team wants to replace manual order updates. The enquiry starts a shared conversation.",
    ],
    [
      "Gather context",
      "A project lead attaches the current workflow and the team’s questions to the enquiry.",
    ],
    [
      "Review the draft",
      "An engineer checks the proposed reply and confirms the next step. Nothing is sent automatically.",
    ],
    [
      "Assign follow-up",
      "The next task stays with the conversation so a teammate can pick it up.",
    ],
  ],
  clipdesk: [
    ["Set up a take", "Choose the input you want to record before you begin."],
    [
      "Get ready",
      "The countdown leaves a moment to settle in before recording starts.",
    ],
    [
      "Start the take",
      "Keep your hands on the keyboard while you record the story.",
    ],
    [
      "Flag a moment",
      "Mark the part worth revisiting so you can find it during editing.",
    ],
  ],
};
const status = ["New", "In review", "Needs approval", "Follow-up"];
const actions = [
  "Read the enquiry",
  "Review the context",
  "Check the reply",
  "Review open tasks",
];
const takes = ["Input selected", "Counting down", "Recording", "Take marked"];
const wave = Array.from({ length: 84 }, (_, i) =>
  Math.round(
    6 +
      Math.abs(
        52 * Math.sin(i * 0.38) * Math.cos(i * 0.15) + 30 * Math.cos(i * 1.73)
      )
  )
);

function RelayScene({ step }: { step: number }) {
  return (
    <div className="bprod-window bprod-inbox" aria-hidden>
      <div className="bprod-bar">
        <RelayMark tone="blue" />
        Relay <span>Enquiries / Retail</span>
      </div>
      <div className="bprod-inbox-body">
        <div className="bprod-inbox-heading">
          <strong>Order updates</strong>
          <span>{status[step]}</span>
        </div>
        <div className="bprod-letter" key={step}>
          <p>
            {
              [
                "Project enquiry",
                "Project context",
                "Draft for approval",
                "Next action",
              ][step]
            }
          </p>
          {
            [
              "“Can we show customers where their order is without checking three different tools?”",
              "Order placed → Warehouse → Carrier. Shipping updates currently travel by email.",
              "“Could we walk through one order from payment to delivery together?”",
              "Project lead · Arrange a walkthrough with the fulfilment team.",
            ][step]
          }
        </div>
        <div className="bprod-checks">
          {actions.map((a, i) => (
            <span key={a} data-at={i === step} data-past={i < step}>
              <i>{i < step ? "✓" : i + 1}</i>
              {a}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function ClipScene({ step }: { step: number }) {
  return (
    <div className="bprod-window bprod-take" aria-hidden>
      <div className="bprod-bar">
        <ClipdeskMark />
        Clipdesk <span>Take 01</span>
      </div>
      <div className="bprod-take-body">
        <div className="bprod-time">
          <span>{takes[step]}</span>
          <strong>
            {["00:00.00", "00:03.00", "00:12.18", "00:18.04"][step]}
          </strong>
        </div>
        <div className="bprod-wave">
          {wave.map((height, i) => (
            <i
              key={i}
              style={{ height: height + "%" }}
              data-on={i < [0, 0, 48, 73][step]}
            />
          ))}
          {step === 3 && <b />}
        </div>
        <div className="bprod-devices">
          <span>Microphone</span>
          <i data-record={step >= 2} />
          <span>{step === 3 ? "1 marker" : "0 markers"}</span>
        </div>
      </div>
    </div>
  );
}

export function Workflow({ slug, flow }: { slug: string; flow: string[] }) {
  const [step, setStep] = useState(0);
  const relay = slug === "relay";
  const [heading, copy] = examples[relay ? "relay" : "clipdesk"][step];
  return (
    <div className="bprod-demo">
      <div className="bprod-scene">
        {relay ? <RelayScene step={step} /> : <ClipScene step={step} />}
      </div>
      <div className="bprod-controls">
        <div className="bprod-caption">
          <span>Interactive example</span>
          <span>
            0{step + 1} / 0{flow.length}
          </span>
        </div>
        <div
          className="bprod-stages"
          role="group"
          aria-label={slug + " example steps"}
        >
          {flow.map((stage, i) => (
            <button
              key={stage}
              type="button"
              aria-pressed={step === i}
              onClick={() => setStep(i)}
            >
              {stage}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="bprod-explanation">
          <h3>{heading}</h3>
          <p>{copy}</p>
        </div>
        <button
          className="bprod-next"
          type="button"
          onClick={() => setStep((step + 1) % flow.length)}
        >
          {step === flow.length - 1 ? "Replay example ↺" : "Next step →"}
        </button>
      </div>
    </div>
  );
}
