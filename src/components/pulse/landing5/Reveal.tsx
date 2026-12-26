"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import s from "./shell.module.css";

/**
 * Rises into place when scrolled to. The server renders it visible; the script
 * hides it only if it is still below the viewport when it mounts, so nothing
 * depends on JavaScript to be seen and nothing on screen ever blinks.
 */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (node.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    node.dataset.rv = "wait";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        node.dataset.rv = "in";
        io.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={[s.reveal, className ?? ""].filter(Boolean).join(" ")}
      style={delay ? ({ "--rv-delay": `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
