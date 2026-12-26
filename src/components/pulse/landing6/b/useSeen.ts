"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * "ssr" until mounted (everything drawn, so nothing depends on a script),
 * "wait" if the element is still below the fold, then "in" once scrolled to.
 * Reduced motion stays on "ssr": the finished drawing, no animation.
 */
export function useSeen(ref: RefObject<HTMLElement | null>) {
  const [phase, setPhase] = useState<"ssr" | "wait" | "in">("ssr");

  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (node.getBoundingClientRect().top < window.innerHeight * 0.85) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setPhase("in");
        io.disconnect();
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    /* Deferred a frame so the hidden state never paints over visible content. */
    const frame = requestAnimationFrame(() => {
      setPhase("wait");
      io.observe(node);
    });
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, [ref]);

  return phase;
}
