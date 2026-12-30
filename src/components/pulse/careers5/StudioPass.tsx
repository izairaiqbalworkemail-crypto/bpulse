"use client";

import { useState, type PointerEvent } from "react";
import s from "./pass.module.css";

const spark = "M0 -25Q2 -3 22 0Q2 2 0 25Q-2 3 -22 0Q-2 -2 0 -25";
const mono = { fontFamily: "var(--mono)", fontSize: 12, letterSpacing: 1.2 };

function Print() {
  return (
    <svg className={s.print} viewBox="0 0 340 406" aria-hidden="true">
      <g fill="white">
        <image href="/icon.svg" x="13" y="28" width="52" height="52" />
        <text x="62" y="65" fontSize="34" fontWeight="650" letterSpacing="-1.7">
          bpulse
        </text>
        <text x="315" y="60" textAnchor="end" style={mono}>
          STUDIO PASS
        </text>
        <path transform="translate(45 137) scale(.82)" d={spark} />
        <path transform="translate(286 273) scale(.53)" d={spark} />
        <path transform="translate(308 251) scale(.29)" d={spark} />
      </g>
      <path transform="translate(284 133) scale(1.4)" fill="#ff7353" d={spark} />
      <path transform="translate(59 289) scale(.86)" fill="#ff7353" d={spark} />
      <g transform="translate(170 206) rotate(-18)">
        <g fill="#baf9d8">
          {Array.from({ length: 7 }, (_, i) => (
            <rect
              key={i}
              x="-26"
              y="-111"
              width="52"
              height="222"
              rx="26"
              transform={`rotate(${(i * 180) / 7})`}
            />
          ))}
        </g>
        <g fill="#171923" className={s.face}>
          <ellipse cx="-24" cy="-18" rx="7.7" ry="17" />
          <ellipse cx="24" cy="-18" rx="7.7" ry="17" />
          <path
            d="M-44 13C-31 56 31 56 44 13"
            fill="none"
            stroke="currentColor"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
        </g>
      </g>
      <g fill="white">
        <path d="M25 341H315" stroke="white" strokeOpacity=".38" />
        <path
          d="M26 370H144"
          stroke="white"
          strokeWidth="22"
          strokeDasharray="2 3 1 2 3 2 4 3 1 3 1 2 4 2 2 2 1 2 2 4 3 2 1 2 1 3 5 2 2 3 1 3 1 2 1 4 3 2 2 3"
        />
        <text x="315" y="375" textAnchor="end" style={mono}>
          LAHORE, PK
        </text>
      </g>
    </svg>
  );
}

function lean(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse") return;
  const pass = event.currentTarget;
  const box = pass.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  pass.style.setProperty("--x", String(x));
  pass.style.setProperty("--y", String(y));
}

/** The hinge stays fixed to the strap while the printed pass turns over. */
export function StudioPass({ facts }: { facts: readonly { value: string; label: string }[] }) {
  const [turned, setTurned] = useState(false);
  return (
    <div className={s.stage}>
      <div className={s.hanger}>
        <div
          className={s.pass}
          data-turned={turned || undefined}
          onPointerMove={lean}
          onPointerLeave={(e) => {
            e.currentTarget.style.removeProperty("--x");
            e.currentTarget.style.removeProperty("--y");
          }}
        >
          <span className={s.turn}>
            <span className={s.front}>
              <Print />
            </span>
            <span className={s.back} id="studio-pass-facts" aria-hidden={!turned}>
              <strong>How we hire</strong>
              {facts.map((fact) => (
                <span key={fact.label}>
                  <b>{fact.value}</b> {fact.label}
                </span>
              ))}
              <small>bpulse.dev/careers</small>
            </span>
          </span>
          <button
            type="button"
            className={s.flip}
            aria-label={
              turned ? "Show the front of the studio pass" : "Flip the studio pass for hiring details"
            }
            aria-describedby={turned ? "studio-pass-facts" : undefined}
            onKeyDown={(e) => {
              if (e.key === "Escape") setTurned(false);
            }}
            onBlur={() => setTurned(false)}
            onClick={() => setTurned(!turned)}
          >
            <svg
              viewBox="0 0 24 24"
              className={s.mobileHint}
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d={
                  turned
                    ? "M6 6l12 12M6 18 18 6"
                    : "M3 10a9 9 0 0 1 16-3l2 3M21 4v6h-6m6 4a9 9 0 0 1-16 3l-2-3m0 6v-6h6"
                }
              />
            </svg>
            <svg
              className={s.hint}
              aria-hidden="true"
              viewBox="0 0 115 93"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            >
              <path d="M101 46c-2 35-54 50-84 24m3 14-5-16 17 1" />
              <g transform="rotate(-9 50 30)">
                <path d="M17 36c2-9 4-15 7-23M18 15q10-3 20-2M18 25l13-2M39 11c-5 12-11 33-2 24m7-11c-6 14-2 14 3 8m-1-13 1-2m5 7-6 21m5-16c14-16 15 9-1 6m20-10-3 12c5-12 10-19 7-2 5-11 11-14 8-5-2 7 0 8 4 4m1-3c14-4 4-12 1-3-3 8 2 11 10 4" />
              </g>
            </svg>
          </button>
        </div>
        <span className={s.hardware} aria-hidden="true" />
      </div>
    </div>
  );
}
