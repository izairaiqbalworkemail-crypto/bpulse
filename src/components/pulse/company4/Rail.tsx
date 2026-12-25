"use client";

import { useRef, type ReactNode } from "react";
import { Arrow } from "./bits";
import a from "./about.module.css";

/** A sideways wall. It scrolls by touch on its own; the buttons move it a screen at a time. */
export function Rail({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const move = (direction: number) => {
    const node = ref.current;
    if (!node) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" });
  };
  return (
    <div className={a.rail}>
      <ul ref={ref} className={a.railList} aria-label={label} tabIndex={0}>
        {children}
      </ul>
      <div className={a.railNav}>
        <button type="button" onClick={() => move(-1)} aria-label="Earlier people">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M17 10H3m6-6-6 6 6 6" />
          </svg>
        </button>
        <button type="button" onClick={() => move(1)} aria-label="More people">
          <Arrow />
        </button>
      </div>
    </div>
  );
}
