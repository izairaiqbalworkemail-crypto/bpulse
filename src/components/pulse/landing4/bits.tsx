"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { bookingUrl } from "@/content/booking";
import l from "./l4.module.css";

export const Arrow = () => (
  <svg viewBox="0 0 20 20" aria-hidden>
    <path d="M3 10h14m-6-6 6 6-6 6" />
  </svg>
);

/** The one action. A scheduling link when the owner has set one, the form otherwise. */
export function Book({
  tone,
  size,
  className,
}: {
  tone?: "ink" | "white";
  size?: "s";
  className?: string;
}) {
  const external = bookingUrl !== null;
  return (
    <a
      className={className ? `${l.book} ${className}` : l.book}
      data-tone={tone}
      data-size={size}
      href={bookingUrl ?? "#call"}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      Book a call
      <i aria-hidden>
        <Arrow />
      </i>
    </a>
  );
}

/** True once the element has entered the viewport. Stays true. */
export function useSeen<T extends Element>(rootMargin = "0px 0px -12% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.08 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin]);
  return [ref, seen] as const;
}

export function Rv({
  children,
  className,
  delay = 0,
  kind = "",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  kind?: "" | "scale";
}) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={className}
      data-rv={kind}
      data-in={seen ? "" : undefined}
      style={delay ? ({ "--d": `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
