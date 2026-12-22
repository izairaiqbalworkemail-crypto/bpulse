"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ladder } from "@/content/ladder";

function offer(id: (typeof ladder)[number]["id"]) {
  return ladder.find((entry) => entry.id === id) ?? null;
}

/** What you hold at the end of each step, drawn as the object itself. */
const art: ReactNode[] = [
  // A written read: a page, already answered.
  <svg key="read" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
    <rect x="34" y="18" width="92" height="124" rx="10" fill="#fff" />
    <path d="M100 18h16a10 10 0 0 1 10 10v16h-16a10 10 0 0 1-10-10z" fill="#FF6547" />
    <path d="M50 62h60M50 80h60M50 98h60M50 116h34" stroke="#171923" strokeWidth="5" strokeLinecap="round" />
  </svg>,
  // A scope and a price: the page, with its figure fixed to it.
  <svg key="scope" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
    <rect x="24" y="26" width="92" height="116" rx="10" fill="#fff" />
    <path d="M40 54h60M40 72h60M40 90h36" stroke="#171923" strokeWidth="5" strokeLinecap="round" />
    <circle cx="108" cy="108" r="32" fill="#3545EE" />
    <path d="M94 108l10 10 18-20" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>,
  // Working software: layers, and the one on top is live.
  <svg key="build" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
    <path d="M80 92 24 64l56-28 56 28z" fill="#fff" opacity=".45" transform="translate(0 40)" />
    <path d="M80 92 24 64l56-28 56 28z" fill="#fff" opacity=".7" transform="translate(0 20)" />
    <path d="M80 92 24 64l56-28 56 28z" fill="#fff" />
    <circle cx="80" cy="64" r="11" fill="#FF6547" />
  </svg>,
  // The handover: the key.
  <svg key="own" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
    <circle cx="58" cy="58" r="30" fill="none" stroke="#fff" strokeWidth="14" />
    <path d="M80 80l48 48M108 108l14-14M122 122l12-12" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
    <circle cx="58" cy="58" r="7" fill="#FF6547" />
  </svg>,
];

const steps = [
  {
    title: "Tell us",
    body: "Describe what you are building, or what is stuck. A named engineer reads it and writes back within one business day.",
    holds: "A written read of your situation",
    offers: ["read"],
    tone: "mist",
  },
  {
    title: "Agree the scope",
    body: "Ninety minutes on your actual problem, or five days inside your repository. You leave with the scope and the price in writing.",
    holds: "A written scope and a fixed price",
    offers: ["session", "check"],
    tone: "mint",
  },
  {
    title: "Build in the open",
    body: "The people named on the scope do the work. You follow progress, findings and documents in your own client workspace.",
    holds: "Working software, in production",
    offers: ["slice", "close"],
    tone: "blue",
  },
  {
    title: "Own it, or keep us on",
    body: "The repository, the notes and the release process are yours. If you want the same people to stay on after launch, they do.",
    holds: "The handover, and a team on call",
    offers: ["standing"],
    tone: "ink",
  },
] as const;

/**
 * How an engagement runs. One line with four stops; choose a stop and the
 * stage beneath it changes: what happens, the thing you hold at the end of
 * it (drawn as the object), and the published offers that buy it. Without
 * scripts, and on small screens, all four stages are simply laid out in order.
 */
export function Path() {
  const [active, setActive] = useState(0);

  return (
    <div className="bp-under-white">
      <section id="process" className="bp-block bp-sheet bp-sheet-mist" aria-labelledby="bp-path-title">
        <div className="bp-shell">
          <div className="bp-head-row">
            <div className="bp-head">
              <p className="bp-label">How engagements work</p>
              <h2 id="bp-path-title" className="bp-display">
                Four steps, and something in your hands after each.
              </h2>
            </div>
            <Link href="/pricing" className="bp-link">
              Every published price
            </Link>
          </div>

          <div className="bp-jr" style={{ ["--bp-jr-at" as string]: active }}>
            <ol className="bp-jr-line" role="tablist" aria-label="The four steps">
              {steps.map((step, i) => (
                <li key={step.title}>
                  <button
                    type="button"
                    role="tab"
                    id={`bp-jr-tab-${i}`}
                    aria-selected={i === active}
                    aria-controls={`bp-jr-stage-${i}`}
                    onClick={() => setActive(i)}
                    className={i === active ? "bp-jr-stop is-on" : i < active ? "bp-jr-stop is-done" : "bp-jr-stop"}
                  >
                    <span className="bp-jr-dot" aria-hidden="true" />
                    <span className="bp-jr-step">Step {i + 1}</span>
                    <span className="bp-jr-name">{step.title}</span>
                  </button>
                </li>
              ))}
            </ol>

            {steps.map((step, i) => (
              <article
                key={step.title}
                id={`bp-jr-stage-${i}`}
                role="tabpanel"
                aria-labelledby={`bp-jr-tab-${i}`}
                className={i === active ? "bp-jr-stage is-on" : "bp-jr-stage"}
              >
                <div className="bp-jr-copy">
                  <p className="bp-jr-kicker">Step {i + 1}</p>
                  <h3 className="bp-jr-title">{step.title}</h3>
                  <p className="bp-jr-body">{step.body}</p>
                  <ul className="bp-jr-offers">
                    {step.offers.map((id) => {
                      const item = offer(id);
                      if (!item) return null;
                      return (
                        <li key={id}>
                          <Link href={item.href}>
                            <span className="bp-jr-offer-name">{item.name}</span>
                            <span className="bp-jr-offer-meter">{item.meter}</span>
                            <span className="bp-jr-offer-price">{item.price}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className={`bp-jr-hold bp-jr-${step.tone}`}>
                  <div className="bp-jr-art">{art[i]}</div>
                  <p className="bp-jr-hold-text">
                    <span>You hold</span>
                    {step.holds}
                  </p>
                </div>
              </article>
            ))}

            <div className="bp-jr-nav">
              <button
                type="button"
                className="bp-btn bp-btn-quiet"
                onClick={() => setActive((value) => Math.max(0, value - 1))}
                disabled={active === 0}
              >
                Back
              </button>
              <button
                type="button"
                className="bp-btn bp-btn-ink"
                onClick={() => setActive((value) => Math.min(steps.length - 1, value + 1))}
                disabled={active === steps.length - 1}
              >
                Next step
                <span className="bp-btn-arrow" aria-hidden="true">
                  →
                </span>
              </button>
              <p className="bp-sample">
                <span className="bp-chip bp-chip-mist">Sample</span>
                See the client workspace with an invented project in it.
                <Link href="/demo" className="bp-link">
                  Open the sample workspace
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
