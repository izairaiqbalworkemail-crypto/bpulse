"use client";

import { useEffect } from "react";
import s from "./w2.module.css";

/**
 * Runs the scroll reveals for the work and capability pages (.rise, .grow).
 *
 * Nothing is hidden until the visitor has scrolled: the server renders every
 * block visible, and it stays visible without JavaScript, before hydration,
 * under reduced motion, in print and in a full-page capture that never
 * scrolls. At the first scroll, only blocks still below the fold are hidden,
 * and each one is shown once, for good, when it arrives.
 */
export function ScrollFlag() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let observer: IntersectionObserver | undefined;
    const waiting = new Set<HTMLElement>();
    const show = (node: HTMLElement) => {
      node.dataset.reveal = "in";
      waiting.delete(node);
      observer?.unobserve(node);
    };
    const showAll = () => [...waiting].forEach(show);
    const arm = () => {
      window.removeEventListener("scroll", arm);
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries)
            // Also covers a jump past the block (an anchor link, the End key).
            if (entry.isIntersecting || entry.boundingClientRect.top < 0)
              show(entry.target as HTMLElement);
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
      );
      for (const node of document.querySelectorAll<HTMLElement>(`.${s.rise}, .${s.grow}`)) {
        if (node.dataset.reveal) continue;
        if (node.getBoundingClientRect().top < window.innerHeight * 0.92) continue;
        node.dataset.reveal = "wait";
        waiting.add(node);
        observer.observe(node);
      }
    };
    if (window.scrollY > 0) arm();
    else window.addEventListener("scroll", arm, { passive: true });
    window.addEventListener("beforeprint", showAll);
    return () => {
      window.removeEventListener("scroll", arm);
      window.removeEventListener("beforeprint", showAll);
      observer?.disconnect();
      showAll();
    };
  }, []);
  return null;
}
