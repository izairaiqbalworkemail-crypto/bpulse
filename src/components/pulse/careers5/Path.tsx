"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Step } from "./data";
import s from "./c5.module.css";

const HOLD = 3800;

/* One small drawing per step: what that step is made of. */
const stage: Record<string, ReactNode> = {
  apply: (
    <svg viewBox="0 0 168 132" aria-hidden="true">
      <rect className={s.gBox} x="24" y="10" width="120" height="112" rx="8" />
      <rect className={s.gField} x="36" y="24" width="96" height="16" rx="4" />
      <rect className={s.gField} x="36" y="46" width="96" height="16" rx="4" />
      <rect className={s.gField} x="36" y="68" width="96" height="22" rx="4" />
      <path className={s.gDraw} d="M42 32h34M42 54h52M42 76h70M42 83h40" pathLength="1" />
      <rect className={s.gFill} x="88" y="98" width="44" height="14" rx="4" />
    </svg>
  ),
  "gate-0": (
    <svg viewBox="0 0 168 132" aria-hidden="true">
      <rect className={s.gBox} x="12" y="10" width="96" height="112" rx="8" />
      <path className={s.gDim} d="M24 28h40" />
      <path className={s.gDraw} d="M24 44h72M24 54h60" pathLength="1" />
      <circle className={s.gOpen} cx="27" cy="72" r="2.5" />
      <circle className={s.gOpen} cx="27" cy="84" r="2.5" />
      <circle className={s.gOpen} cx="27" cy="96" r="2.5" />
      <path className={s.gDraw} d="M36 72h56M36 84h48M36 96h58" pathLength="1" />
      <path className={s.gCut} d="M24 110h44" pathLength="1" />
      <circle className={s.gDim} cx="136" cy="40" r="20" />
      <path className={s.gClock} d="M136 20a20 20 0 1 1 0 40a20 20 0 1 1 0-40" pathLength="1" />
      <path className={s.gBoxOn} d="M136 29v11l7 5" />
      <text className={s.gText} x="136" y="78" textAnchor="middle">48 h</text>
    </svg>
  ),
  "gate-1": (
    <svg viewBox="0 0 168 132" aria-hidden="true">
      <circle className={s.gBoxOn} cx="36" cy="34" r="12" />
      <circle className={s.gBox} cx="132" cy="34" r="12" />
      <path className={s.gFlow} d="M52 34h64" pathLength="1" />
      <path className={s.gDim} d="M30 34a6 6 0 0 1 12 0M126 34a6 6 0 0 1 12 0" />
      <rect className={s.gBox} x="24" y="60" width="120" height="62" rx="8" />
      <path className={s.gDim} d="M52 76h60M52 91h76M52 106h48" />
      <path className={s.gTick} d="M35 76.3l3 3 5-5.6M35 91.3l3 3 5-5.6M35 106.3l3 3 5-5.6" pathLength="1" />
    </svg>
  ),
  "gate-2": (
    <svg viewBox="0 0 168 132" aria-hidden="true">
      <rect className={s.gBox} x="12" y="14" width="112" height="104" rx="8" />
      <path className={s.gDim} d="M12 32h112" />
      <circle className={s.gFace} cx="23" cy="23" r="2.5" />
      <circle className={s.gFace} cx="32" cy="23" r="2.5" />
      <path className={s.gDraw} d="M24 46h36M34 58h58M34 70h44M34 82h66M24 94h28" pathLength="1" />
      <path className={s.gDim} d="M24 106h52" />
      <circle className={s.gSeal} cx="136" cy="94" r="20" />
      <path className={s.gTick} d="M127 94.5l6 6 11-12" pathLength="1" />
    </svg>
  ),
  "gate-3": (
    <svg viewBox="0 0 168 132" aria-hidden="true">
      <rect className={s.gBoxOn} x="56" y="20" width="56" height="72" rx="6" />
      <path className={s.gDim} d="M66 36h36M66 48h28M66 60h36M66 72h20" />
      <circle className={s.gBox} cx="22" cy="56" r="12" />
      <circle className={s.gBox} cx="146" cy="56" r="12" />
      <path className={s.gFlow} d="M34 56h18M134 56h-18" pathLength="1" />
      <path className={s.gDim} d="M22 76v24h124v-24" strokeDasharray="3 4" />
      <path className={s.gDim} d="M84 100v6" />
      <circle className={s.gSeal} cx="84" cy="114" r="10" />
      <path className={s.gTick} d="M79.5 114.3l3 3 5.5-6M17.5 56.3l3 3 5-5.6M141.5 56.3l3 3 5-5.6" pathLength="1" />
    </svg>
  ),
  "gate-4": (
    <svg viewBox="0 0 168 132" aria-hidden="true">
      {Array.from({ length: 13 }, (_, i) => (
        <rect key={i} className={s.gWeek} style={{ animationDelay: `${0.15 + i * 0.07}s` }} x={12 + i * 11.3} y={58 - (i % 4 === 0 ? 6 : 0)} width="7" height={22 + (i % 4 === 0 ? 6 : 0)} rx="2" />
      ))}
      <path className={s.gDim} d="M12 92h144" />
      <text className={s.gText} x="12" y="108">Day 1</text>
      <text className={s.gText} x="156" y="108" textAnchor="end">Day 90</text>
      <path className={s.gFlow} d="M12 36h112" pathLength="1" />
      <circle className={s.gBoxOn} cx="12" cy="36" r="4" />
      <circle className={s.gSeal} cx="140" cy="36" r="14" />
      <path className={s.gTick} d="M134 36.4l4 4 7.5-8" pathLength="1" />
    </svg>
  ),
};

/**
 * The hiring path, drawn: the application and the five gates on one line, and
 * a sample of what each step is made of. The server renders it at Gate 0 with
 * everything readable; the script only advances it.
 */
export function Path({ steps }: { steps: Step[] }) {
  const [at, setAt] = useState(1);
  const [auto, setAuto] = useState(true);
  const held = useRef(false);

  useEffect(() => {
    if (!auto) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (held.current || document.hidden) return;
      setAt((value) => (value + 1) % steps.length);
    }, HOLD);
    return () => window.clearInterval(timer);
  }, [auto, steps.length]);

  const pick = (index: number) => {
    setAuto(false);
    setAt(index);
  };

  return (
    <figure
      className={s.path}
      onPointerEnter={() => (held.current = true)}
      onPointerLeave={() => (held.current = false)}
    >
      <div className={s.pathCard}>
        <div className={s.pathHead}>
          <span>The path from application to client work</span>
          <b>
            {String(at + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
          </b>
        </div>

        <ol className={s.track}>
          {steps.map((step, index) => {
            const state = index < at ? "done" : index === at ? "on" : "todo";
            return (
              <li key={step.id} data-s={state} data-last={index === steps.length - 1 || undefined}>
                {index > 0 ? (
                  <span className={s.link} aria-hidden="true">
                    <i />
                  </span>
                ) : null}
                <button
                  type="button"
                  className={s.node}
                  aria-current={index === at ? "step" : undefined}
                  onClick={() => pick(index)}
                >
                  <svg className={s.dot} viewBox="0 0 28 28" aria-hidden="true">
                    <circle className={s.halo} cx="14" cy="14" r="13" />
                    <circle className={s.ring} cx="14" cy="14" r="9" />
                    <circle className={s.core} cx="14" cy="14" r="3.5" />
                    <path className={s.tick} d="M10 14.4l2.7 2.7 5.4-5.8" />
                  </svg>
                  <span className={s.nodeTag}>{step.tag}</span>
                  <span className={s.nodeName}>{step.short}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className={s.sheets}>
          {steps.map((step, index) => (
            <div key={step.id} className={s.sheet} data-on={index === at || undefined} aria-hidden={index !== at}>
              <div className={s.sheetHead}>
                <b>{step.title}</b>
                <span>Sample</span>
              </div>
              <div className={s.sheetBody}>
              <div className={s.stage}>{stage[step.id]}</div>
              <dl className={s.rows}>
                {step.rows.map((row, i) => (
                  <div key={row.label} style={{ transitionDelay: `${120 + i * 90}ms` }}>
                    <dt>{row.label}</dt>
                    <dd>
                      {row.value}
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <circle cx="8" cy="8" r="7.25" />
                        <path d="M5 8.3l2 2 4-4.3" />
                      </svg>
                    </dd>
                  </div>
                ))}
              </dl>
              </div>
              <div className={s.sheetFoot}>
                <span>{step.foot}</span>
                <em>{step.chip}</em>
              </div>
            </div>
          ))}
        </div>
      </div>

      <figcaption className={s.pathNote}>
        <span>Illustration of the process. Sample content.</span>
        <button type="button" onClick={() => setAuto((value) => !value)} aria-pressed={!auto}>
          {auto ? "Pause" : "Play"}
        </button>
      </figcaption>
    </figure>
  );
}
