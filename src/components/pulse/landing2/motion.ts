"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True once the element has entered the viewport. Stays true. */
export function useSeen<T extends Element>(rootMargin = "0px 0px -14% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setSeen(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin]);
  return [ref, seen] as const;
}

/* One scroll listener for the page; each subscriber reads its own box. */
const watchers = new Set<() => void>();
let frame = 0;
function tick() {
  frame = 0;
  watchers.forEach((run) => run());
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(tick);
}
function watch(run: () => void) {
  if (watchers.size === 0) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
  }
  watchers.add(run);
  schedule();
  return () => {
    watchers.delete(run);
    if (watchers.size === 0) {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    }
  };
}

/**
 * Writes scroll position into custom properties on the element, which the
 * stylesheet turns into transforms:
 *   --c  the element's centre relative to the viewport centre, -1 to 1
 *   --q  0 to 1 as the element travels from `from` to `to` (fractions of the
 *        viewport height at which its top edge sits)
 * Does nothing under reduced motion, so the resting styles apply.
 */
export function useScrollVars<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { from = 0.9, to = 0.25 }: { from?: number; to?: number } = {},
) {
  useEffect(() => {
    const node = ref.current;
    if (!node || reduced()) return;
    node.dataset.live = "1";
    return watch(() => {
      const box = node.getBoundingClientRect();
      const vh = window.innerHeight;
      if (box.bottom < -vh * 0.5 || box.top > vh * 1.5) return;
      const c = (box.top + box.height / 2 - vh / 2) / vh;
      const q = (vh * from - box.top) / (vh * (from - to));
      node.style.setProperty("--c", Math.max(-1, Math.min(1, c)).toFixed(4));
      node.style.setProperty("--q", Math.max(0, Math.min(1, q)).toFixed(4));
    });
  }, [ref, from, to]);
}

/**
 * Writes the pointer position over the element into --mx / --my (-1 to 1),
 * eased, for fine pointers only. Returns to rest when the pointer leaves.
 */
export function usePointerVars<T extends HTMLElement>(ref: RefObject<T | null>) {
  useEffect(() => {
    const node = ref.current;
    if (!node || reduced() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      return;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    const step = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      node.style.setProperty("--mx", x.toFixed(4));
      node.style.setProperty("--my", y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      tx = ((event.clientX - box.left) / box.width) * 2 - 1;
      ty = ((event.clientY - box.top) / box.height) * 2 - 1;
      kick();
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    return () => {
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}

const noop = () => () => {};
/** False on the server and during hydration, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
