"use client";

import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { PRIMARY_ACTION } from "./journeys";
import { useSeen } from "./motion";
import s from "./landing.module.css";

const Arrow = () => (
  <svg viewBox="0 0 20 20" aria-hidden>
    <path d="M3 10h14m-6-6 6 6-6 6" />
  </svg>
);

/** The one primary action. Always the same words, always the review form. */
export function PrimaryAction({ light = false }: { light?: boolean }) {
  return (
    <a href="#start" className={light ? `${s.cta} ${s.ctaLight}` : s.cta}>
      <span>{PRIMARY_ACTION}</span>
      <i aria-hidden>
        <Arrow />
      </i>
    </a>
  );
}

export function MoreLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={className ? `${s.link} ${className}` : s.link}>
      {children}
      <svg viewBox="0 0 16 16" aria-hidden>
        <path d="M4 12 12 4M5.5 4H12v6.5" />
      </svg>
    </Link>
  );
}

/** Lifts its content into place the first time it is seen. */
export function Reveal({
  children,
  as: Tag = "div",
  kind = "rise",
  delay = 0,
  className,
}: {
  children?: ReactNode;
  as?: "div" | "li" | "header" | "p" | "figure";
  kind?: "rise" | "left" | "scale";
  delay?: number;
  className?: string;
}) {
  const [ref, seen] = useSeen<HTMLElement>();
  const Element = Tag as "div";
  return (
    <Element
      ref={ref as React.Ref<HTMLDivElement>}
      className={className}
      data-rv={kind}
      data-in={seen ? "1" : undefined}
      style={delay ? ({ "--d": `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </Element>
  );
}
