"use client";

import { useRef, type CSSProperties } from "react";
import { MoreLink, Reveal } from "./bits";
import { useScrollVars } from "./motion";
import shared from "./landing.module.css";
import s from "./Process.module.css";

const steps = [
  { id: "brief", title: "Brief", line: "Tell us what you need. A written reply in one business day." },
  { id: "scope", title: "Written scope", line: "Scope and price are fixed in writing before any code." },
  { id: "build", title: "Build", line: "Weekly written updates while the work ships." },
  { id: "handover", title: "Handover", line: "Runbook, training, our access revoked. The code is yours." },
] as const;

/* Each glyph assembles as its own share of the scroll passes (--t, 0 to 1). */
function Glyph({ id }: { id: (typeof steps)[number]["id"] }) {
  if (id === "brief")
    return (
      <svg viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r="96" fill="#E3E8FF" />
        <g className={s.gTilt}>
          <rect x="52" y="44" width="96" height="116" rx="14" fill="#fff" stroke="#CBD3FF" strokeWidth="2" />
          <circle cx="72" cy="68" r="9" fill="#FF6547" />
          <rect className={s.gGrow} x="66" y="92" width="68" height="9" rx="4.5" fill="#171923" />
          <rect className={s.gGrow} style={{ "--o": 0.2 } as CSSProperties} x="66" y="112" width="52" height="9" rx="4.5" fill="#171923" fillOpacity="0.3" />
          <rect className={s.gGrow} style={{ "--o": 0.4 } as CSSProperties} x="66" y="132" width="36" height="9" rx="4.5" fill="#171923" fillOpacity="0.3" />
        </g>
      </svg>
    );
  if (id === "scope")
    return (
      <svg viewBox="0 0 200 200" aria-hidden>
        <rect x="6" y="6" width="188" height="188" rx="44" fill="#D9F7E8" />
        <rect x="48" y="40" width="104" height="124" rx="14" fill="#fff" stroke="#9FDDBF" strokeWidth="2" />
        <rect x="64" y="60" width="72" height="9" rx="4.5" fill="#171923" />
        <rect x="64" y="80" width="56" height="9" rx="4.5" fill="#171923" fillOpacity="0.3" />
        <rect x="64" y="100" width="64" height="9" rx="4.5" fill="#171923" fillOpacity="0.3" />
        <g className={s.gStamp}>
          <circle cx="132" cy="140" r="30" fill="#0C6B43" />
          <path d="m118 140 10 10 19-21" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    );
  if (id === "build")
    return (
      <svg viewBox="0 0 200 200" aria-hidden>
        <path d="M4 196V100a96 96 0 0 1 192 0v96z" fill="#FFE4DD" />
        <g className={s.gStack} style={{ "--o": 0 } as CSSProperties}>
          <rect x="44" y="140" width="112" height="34" rx="9" fill="#171923" />
        </g>
        <g className={s.gStack} style={{ "--o": 0.25 } as CSSProperties}>
          <rect x="44" y="100" width="70" height="34" rx="9" fill="#3545EE" />
          <rect x="120" y="100" width="36" height="34" rx="9" fill="#FF6547" />
        </g>
        <g className={s.gStack} style={{ "--o": 0.5 } as CSSProperties}>
          <rect x="68" y="60" width="64" height="34" rx="9" fill="#fff" stroke="#F3B3A4" strokeWidth="2" />
        </g>
      </svg>
    );
  return (
    <svg viewBox="0 0 200 200" aria-hidden>
      <circle cx="100" cy="100" r="96" fill="#3545EE" />
      <rect x="112" y="64" width="52" height="72" rx="12" fill="#fff" fillOpacity="0.16" stroke="#fff" strokeWidth="2" strokeDasharray="4 6" />
      <g className={s.gPass}>
        <circle cx="74" cy="100" r="22" fill="none" stroke="#fff" strokeWidth="9" />
        <path d="M96 100h52m-14 0v16m-16-16v12" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function Process() {
  const ref = useRef<HTMLOListElement>(null);
  useScrollVars(ref, { from: 0.82, to: 0.18 });

  return (
    <section id="how" className={`${shared.section} ${s.process}`} aria-labelledby="l2-how-title">
      <div className={shared.shell}>
        <Reveal as="header" className={`${shared.head} ${s.head}`}>
          <h2 id="l2-how-title" className={shared.h2}>
            Four steps, all <em>in writing.</em>
          </h2>
          <div className={s.aside}>
            <p className={shared.lede}>You know the scope and the price before any code is written.</p>
            <MoreLink href="/how-it-works">How it works in detail</MoreLink>
          </div>
        </Reveal>
        <ol ref={ref} className={s.track}>
          <li className={s.rail} aria-hidden>
            <span className={s.fill} />
            <span className={s.runner} />
          </li>
          {steps.map((step, i) => (
            <li key={step.id} className={s.step} style={{ "--i": i } as CSSProperties}>
              <span className={s.glyph}>
                <Glyph id={step.id} />
              </span>
              <span className={s.dot} aria-hidden />
              <h3>{step.title}</h3>
              <p>{step.line}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
