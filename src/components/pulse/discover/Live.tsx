"use client";

import { useEffect } from "react";

/**
 * Marks the page live and lifts each `[data-rv]` block into place the first
 * time it is seen. The hidden state exists only after this runs, so the page
 * is complete without JavaScript and before hydration.
 */
export function Live({ id }: { id: string }) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-dsc]");
    if (!root || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.in = "1";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
    );
    root
      .querySelectorAll<HTMLElement>("[data-rv]:not([data-in])")
      .forEach((node) => observer.observe(node));
    root.dataset.live = "1";
    return () => observer.disconnect();
  }, [id]);
  return null;
}
