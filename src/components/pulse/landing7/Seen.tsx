"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * One motion driver for a block. The server renders everything finished
 * ("ssr"). After mounting, a block still below the fold waits, then plays its
 * children's `data-a` animations once when scrolled to. `data-live` is on only
 * while the block is on screen, so loops rest when nobody can see them.
 * Reduced motion stays on the finished drawing.
 */
export function Seen({
  children,
  className,
  as: Tag = "div",
  id,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "header" | "li";
  id?: string;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [seen, setSeen] = useState<"ssr" | "wait" | "in">("ssr");
  const [live, setLive] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const liveness = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting));
    liveness.observe(node);
    let once: IntersectionObserver | undefined;
    let frame = 0;
    if (node.getBoundingClientRect().top >= window.innerHeight * 0.9) {
      once = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          setSeen("in");
          once?.disconnect();
        },
        { rootMargin: "0px 0px -16% 0px" },
      );
      frame = requestAnimationFrame(() => {
        setSeen("wait");
        once?.observe(node);
      });
    }
    return () => {
      cancelAnimationFrame(frame);
      liveness.disconnect();
      once?.disconnect();
    };
  }, []);

  const Element = Tag as "div";
  return (
    <Element
      ref={ref as React.RefObject<HTMLDivElement>}
      id={id}
      aria-labelledby={labelledBy}
      className={className}
      data-seen={seen}
      data-live={live ? "1" : undefined}
    >
      {children}
    </Element>
  );
}
