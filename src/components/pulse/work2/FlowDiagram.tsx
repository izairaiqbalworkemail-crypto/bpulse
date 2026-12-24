"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import s from "./w2.module.css";

const icons = [
  "M5 12h14M13 6l6 6-6 6",
  "M4 7h16M4 12h10M4 17h13",
  "M8 8l-4 4 4 4M16 8l4 4-4 4",
  "M5 12.5l4.5 4.5L19 7.5",
];

/**
 * The approach as one diagram. Every step is rendered on the server and stays
 * readable; with scripting, a marker walks the track and the steps light up in
 * turn. Clicking or tapping a step holds it.
 */
export function FlowDiagram({
  labels,
  texts,
}: {
  labels: string[];
  texts?: readonly string[];
}) {
  const n = labels.length;
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(false);
  const [at, setAt] = useState(n - 1);

  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearInterval(timer);
        if (!entry.isIntersecting || held) return;
        setLive(true);
        setAt(0);
        timer = window.setInterval(() => setAt((i) => (i + 1) % n), 2600);
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [n, held]);

  const style = {
    "--n": n,
    "--p": live ? at / Math.max(1, n - 1) : 1,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={live ? `${s.flow} ${s.live}` : s.flow}
      style={style}
      role="list"
    >
      <span className={s.track} aria-hidden="true">
        <span className={s.trackFill} />
      </span>
      <span className={s.runner} aria-hidden="true">
        <i />
      </span>
      {labels.map((label, i) => (
        <div role="listitem" key={label}>
          <button
            type="button"
            className={s.step}
            data-on={live && i === at}
            data-done={!live || i < at}
            aria-pressed={live && held ? i === at : undefined}
            onClick={() => {
              setLive(true);
              setHeld(true);
              setAt(i);
            }}
          >
            <span className={s.dot} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d={icons[i % icons.length]} />
              </svg>
            </span>
            <span className={s.stepName}>{label}</span>
            {texts?.[i] ? <span className={s.stepText}>{texts[i]}</span> : null}
          </button>
        </div>
      ))}
    </div>
  );
}
