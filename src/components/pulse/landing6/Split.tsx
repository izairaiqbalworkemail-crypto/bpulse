"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import h from "./Hero.module.css";

/** Where the handle rests: 40% idea, 60% shipped. */
const REST = 40;
const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

/**
 * The hero's two states and the handle between them. The idea layer lies
 * underneath; the shipped layer is clipped from the handle to the right edge.
 * The handle is a slider: drag it (pointer or touch), or use the arrow keys,
 * Home and End. It sweeps once on load, rests at 40/60 and gives way to the
 * shipped side a little as the page scrolls. The server renders it at rest.
 */
export function Split({ idea, shipped }: { idea: ReactNode; shipped: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const live = useRef({ base: REST, scroll: 0, held: false, taken: false, sweep: 0 });
  const [now, setNow] = useState(100 - REST);

  const paint = () => {
    const node = stage.current;
    if (!node) return;
    const at = clamp(live.current.base - live.current.scroll);
    node.style.setProperty("--split", `${at.toFixed(2)}%`);
    setNow(Math.round(100 - at));
  };

  const take = (value: number) => {
    const state = live.current;
    cancelAnimationFrame(state.sweep);
    state.taken = true;
    state.scroll = 0;
    state.base = clamp(value);
    paint();
  };

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const state = live.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let mx = 0;
    let my = 0;
    let tx = 0;
    let ty = 0;

    const onScroll = () => {
      const y = window.scrollY;
      node.style.setProperty("--sy", String(Math.min(y, 1600)));
      if (state.taken) return;
      state.scroll = Math.min(28, (y / Math.max(1, window.innerHeight)) * 46);
      paint();
    };
    /* Pointer parallax, eased; both layers read the same two numbers so they stay registered. */
    const tick = () => {
      mx += (tx - mx) * 0.08;
      my += (ty - my) * 0.08;
      node.style.setProperty("--mx", mx.toFixed(3));
      node.style.setProperty("--my", my.toFixed(3));
      frame = Math.abs(tx - mx) + Math.abs(ty - my) > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = node.getBoundingClientRect();
      tx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      ty = clamp(((event.clientY - rect.top) / Math.min(rect.height, window.innerHeight)) * 2 - 1, -1, 1);
      if (!frame) frame = requestAnimationFrame(tick);
    };

    if (!calm) {
      window.addEventListener("scroll", onScroll, { passive: true });
      node.addEventListener("pointermove", onMove);
      onScroll();
      /* One sweep on load: out to the idea, across to shipped, back to rest. */
      if (window.scrollY < 80) {
        const keys = [
          { to: 86, ms: 650 },
          { to: 6, ms: 1400 },
          { to: REST, ms: 900 },
        ];
        let from = REST;
        let index = 0;
        let start = 0;
        const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        const run = (time: number) => {
          if (state.taken || state.held) return;
          if (!start) start = time;
          const key = keys[index];
          const t = Math.min(1, (time - start) / key.ms);
          state.base = from + (key.to - from) * ease(t);
          paint();
          if (t >= 1) {
            from = key.to;
            index += 1;
            start = 0;
            if (index >= keys.length) return;
          }
          state.sweep = requestAnimationFrame(run);
        };
        const timer = window.setTimeout(() => {
          state.sweep = requestAnimationFrame(run);
        }, 700);
        return () => {
          window.clearTimeout(timer);
          cancelAnimationFrame(state.sweep);
          cancelAnimationFrame(frame);
          window.removeEventListener("scroll", onScroll);
          node.removeEventListener("pointermove", onMove);
        };
      }
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      node.removeEventListener("pointermove", onMove);
    };
  }, []);

  const fromPointer = (event: PointerEvent<HTMLElement>) => {
    const node = stage.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    take(((event.clientX - rect.left) / rect.width) * 100);
  };

  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const at = clamp(live.current.base - live.current.scroll);
    const stepBy = event.shiftKey ? 10 : 4;
    /* Right and Up reveal more of the shipped side, as a slider's value rising. */
    const next =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? at - stepBy
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? at + stepBy
          : event.key === "Home"
            ? 100
            : event.key === "End"
              ? 0
              : null;
    if (next === null) return;
    event.preventDefault();
    take(next);
  };

  return (
    <div ref={stage} className={h.stage} style={{ "--split": `${REST}%` } as CSSProperties}>
      <div className={h.layer} data-side="sketch" aria-hidden="true">
        {idea}
      </div>
      <div className={h.layer} data-side="shipped">
        {shipped}
      </div>
      <div className={h.handle}>
        <button
          type="button"
          role="slider"
          className={h.grip}
          aria-label="Reveal the shipped product"
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={now}
          aria-valuetext={`${now}% shipped, ${100 - now}% idea`}
          onKeyDown={onKey}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            live.current.held = true;
            fromPointer(event);
          }}
          onPointerMove={(event) => {
            if (live.current.held) fromPointer(event);
          }}
          onPointerUp={() => {
            live.current.held = false;
          }}
          onPointerCancel={() => {
            live.current.held = false;
          }}
        >
          <span className={h.tagIdea}>Idea</span>
          <span className={h.knob}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7.500 5.500L3 10l4.500 4.500M12.500 5.500L17 10l-4.500 4.500" />
            </svg>
          </span>
          <span className={h.tagShipped}>Shipped</span>
        </button>
      </div>
    </div>
  );
}
