"use client";

import { useEffect, useState } from "react";
import { callHref, callIsExternal } from "./routes";
import c from "./c4.module.css";

export const Arrow = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d="M3 10h14m-6-6 6 6-6 6" />
  </svg>
);

const outside = callIsExternal ? { target: "_blank", rel: "noopener noreferrer" } : {};

/** The one action, worded the same everywhere. */
export function Book({ tone, className }: { tone?: "ink" | "white"; className?: string }) {
  return (
    <a
      className={className ? `${c.book} ${className}` : c.book}
      data-tone={tone}
      data-c4-cta=""
      href={callHref}
      {...outside}
    >
      Book a call
      <i aria-hidden="true">
        <Arrow />
      </i>
    </a>
  );
}

/**
 * A slim bar on phones. It steps aside whenever a real "Book a call"
 * (anything marked data-c4-cta) is already on screen.
 */
export function StickyBook({ onPick }: { onPick?: () => void }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const marks = Array.from(document.querySelectorAll("[data-c4-cta]"));
    if (!marks.length || !("IntersectionObserver" in window)) return;
    const inView = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) inView.add(entry.target);
        else inView.delete(entry.target);
      }
      setOn(inView.size === 0);
    });
    marks.forEach((mark) => observer.observe(mark));
    return () => observer.disconnect();
  }, []);

  return (
    <div className={c.sticky} data-on={on || undefined} aria-hidden={!on}>
      <a
        className={c.book}
        href={callHref}
        tabIndex={on ? 0 : -1}
        onClick={
          onPick
            ? (event) => {
                event.preventDefault();
                onPick();
              }
            : undefined
        }
        {...(onPick ? {} : outside)}
      >
        Book a call
        <i aria-hidden="true">
          <Arrow />
        </i>
      </a>
    </div>
  );
}

/**
 * Makes the blocks marked data-rv that start below the screen wait, then
 * lets each one rise the first time it arrives. Nothing on screen at load
 * is ever hidden.
 */
export function Reveals() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const blocks = Array.from(document.querySelectorAll<HTMLElement>("[data-rv]"));
    const fold = window.innerHeight;
    const waiting = blocks.filter((block) => block.getBoundingClientRect().top > fold);
    waiting.forEach((block) => block.setAttribute("data-wait", ""));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.removeAttribute("data-wait");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    waiting.forEach((block) => observer.observe(block));
    return () => {
      observer.disconnect();
      waiting.forEach((block) => block.removeAttribute("data-wait"));
    };
  }, []);
  return null;
}
