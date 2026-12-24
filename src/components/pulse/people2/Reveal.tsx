"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";

/**
 * Marks a block "wait" while it is below the viewport and "in" once it
 * arrives. The motion itself is in the stylesheet ([data-reveal]).
 *
 * Nothing is hidden until the visitor has scrolled: the server renders every
 * block visible, and it stays visible without JavaScript, before hydration,
 * under reduced motion, in print and in a full-page capture that never
 * scrolls. Only blocks still below the fold at the first scroll are hidden,
 * so nothing on screen ever flashes.
 */
export function useReveal(ref: RefObject<HTMLElement | null>, fold = 0.92) {
  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let observer: IntersectionObserver | undefined;
    const show = () => {
      if (node.dataset.reveal === "wait") node.dataset.reveal = "in";
      observer?.disconnect();
    };
    const arm = () => {
      window.removeEventListener("scroll", arm);
      if (node.getBoundingClientRect().top < window.innerHeight * fold) return;
      node.dataset.reveal = "wait";
      observer = new IntersectionObserver(
        (entries) => {
          // Also covers a jump past the block (an anchor link, the End key).
          if (entries.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) show();
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
      );
      observer.observe(node);
    };
    if (window.scrollY > 0) arm();
    else window.addEventListener("scroll", arm, { passive: true });
    window.addEventListener("beforeprint", show);
    return () => {
      window.removeEventListener("scroll", arm);
      window.removeEventListener("beforeprint", show);
      observer?.disconnect();
    };
  }, [ref, fold]);
}

export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "li" | "section" | "figure" | "p";
}) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const Element = Tag as "div";
  return (
    <Element
      ref={ref as React.Ref<HTMLDivElement>}
      className={className}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </Element>
  );
}
