"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import s from "./Deliverables.module.css";

/**
 * The horizontal timeline: scrolls natively (wheel, touch, keyboard), can be
 * dragged with a mouse, and reports its position to the progress line. On
 * narrow screens the CSS lays the same list out vertically and none of this runs.
 */
export function Timeline({ children, label, hint }: { children: ReactNode; label: string; hint: string }) {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [edge, setEdge] = useState<"start" | "mid" | "end">("start");

  const sync = useCallback(() => {
    const node = scroller.current;
    if (!node || !root.current) return;
    const max = node.scrollWidth - node.clientWidth;
    const p = max > 4 ? node.scrollLeft / max : 0;
    root.current.style.setProperty("--p", p.toFixed(4));
    setEdge(max <= 4 || p < 0.01 ? "start" : p > 0.99 ? "end" : "mid");
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [sync]);

  const by = (direction: 1 | -1) => {
    const node = scroller.current;
    if (!node) return;
    const stop = node.querySelector("li");
    const width = stop ? stop.getBoundingClientRect().width + 24 : 344;
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    node.scrollBy({ left: direction * width, behavior: smooth ? "smooth" : "auto" });
  };

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || !scroller.current) return;
    drag.current = { x: event.clientX, left: scroller.current.scrollLeft, moved: false };
  };
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const node = scroller.current;
    if (!state || !node) return;
    const dx = event.clientX - state.x;
    if (!state.moved && Math.abs(dx) < 5) return;
    if (!state.moved) {
      state.moved = true;
      node.setPointerCapture(event.pointerId);
      node.dataset.drag = "";
    }
    node.scrollLeft = state.left - dx;
  };
  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    const node = scroller.current;
    if (drag.current?.moved && node) {
      if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
      delete node.dataset.drag;
    }
    drag.current = null;
  };

  return (
    <div ref={root} className={s.timeline} data-edge={edge}>
      <div className={s.bar}>
        <span className={s.hint}>{hint}</span>
        <span className={s.progress} aria-hidden="true">
          <i />
        </span>
        <button type="button" className={s.nav} onClick={() => by(-1)} disabled={edge === "start"} aria-label="Earlier in the timeline">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13 8H3M7 4L3 8l4 4" />
          </svg>
        </button>
        <button type="button" className={s.nav} onClick={() => by(1)} disabled={edge === "end"} aria-label="Later in the timeline">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </button>
      </div>
      <div
        ref={scroller}
        className={s.scroller}
        role="group"
        aria-label={label}
        tabIndex={0}
        onScroll={sync}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {children}
      </div>
    </div>
  );
}
