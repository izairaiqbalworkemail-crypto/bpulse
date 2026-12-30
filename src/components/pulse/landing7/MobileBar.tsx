"use client";

import { useEffect, useState } from "react";
import s from "./landing.module.css";

/** Phone only: the one action, kept in reach between the hero and the close. */
export function MobileBar() {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  const visible = show || focused;

  useEffect(() => {
    const hero = document.querySelector("[data-l7-hero]");
    const close = document.getElementById("free-read");
    const cleanup = document.getElementById("l7-cleanup")?.closest("section");
    if (!hero || !close || !("IntersectionObserver" in window)) return;
    const on = new Map<Element, boolean>();
    let previous = window.scrollY;
    let hideTimer = 0;
    const scroll = () => {
      const change = window.scrollY - previous;
      if (Math.abs(change) < 12) return;
      previous = window.scrollY;
      const reveal = change < 0 && !on.get(hero) && !on.get(close) && !(cleanup && on.get(cleanup));
      setShow(reveal);
      window.clearTimeout(hideTimer);
      if (reveal) hideTimer = window.setTimeout(() => setShow(false), 2800);
    };
    window.addEventListener("scroll", scroll, { passive: true });
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) on.set(entry.target, entry.isIntersecting);
      if (entries.some((entry) => entry.isIntersecting)) setShow(false);
    });
    io.observe(hero);
    io.observe(close);
    if (cleanup) io.observe(cleanup);
    return () => {
      io.disconnect();
      window.clearTimeout(hideTimer);
      window.removeEventListener("scroll", scroll);
    };
  }, []);

  return (
    <div className={s.bar} data-show={visible ? "1" : undefined} aria-hidden={!visible}>
      <a
        href="#free-read"
        tabIndex={visible ? 0 : -1}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        Get a free review
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M4 10h12M11 5l5 5-5 5" />
        </svg>
      </a>
    </div>
  );
}
