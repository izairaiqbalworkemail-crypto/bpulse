"use client";

import { useEffect } from "react";

/**
 * Scroll reveals for every block marked `data-rv`.
 *
 * The server renders each block visible and it stays visible without
 * JavaScript, before hydration, under reduced motion and in print. Only at the
 * first scroll are blocks still below the fold hidden, and each is shown once,
 * for good, when it arrives.
 */
export function Reveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let observer: IntersectionObserver | undefined;
    const waiting = new Set<HTMLElement>();
    const show = (node: HTMLElement) => {
      node.dataset.rv = "in";
      waiting.delete(node);
      observer?.unobserve(node);
    };
    const showAll = () => [...waiting].forEach(show);
    const arm = () => {
      window.removeEventListener("scroll", arm);
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries)
            if (entry.isIntersecting || entry.boundingClientRect.top < 0)
              show(entry.target as HTMLElement);
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
      );
      for (const node of document.querySelectorAll<HTMLElement>("[data-rv]")) {
        if (node.dataset.rv) continue;
        if (node.getBoundingClientRect().top < window.innerHeight * 0.92) continue;
        node.dataset.rv = "wait";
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
