"use client";

import { useEffect, useState } from "react";
import s from "./landing.module.css";

/** Phone only: the one action, kept in reach between the hero and the close. */
export function MobileBar() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hero = document.querySelector("[data-l7-hero]");
    const close = document.querySelector("[data-l7-close]");
    const cleanup = document.getElementById("l7-cleanup")?.closest("section");
    if (!hero || !close || !("IntersectionObserver" in window)) return;
    const on = new Map<Element, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) on.set(entry.target, entry.isIntersecting);
      setShow(!on.get(hero) && !on.get(close) && !(cleanup && on.get(cleanup)));
    });
    io.observe(hero);
    io.observe(close);
    if (cleanup) io.observe(cleanup);
    return () => io.disconnect();
  }, []);

  return (
    <div className={s.bar} data-show={show ? "1" : undefined} aria-hidden={!show}>
      <a href="#free-read" tabIndex={show ? 0 : -1}>
        Get my free read
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M4 10h12M11 5l5 5-5 5" />
        </svg>
      </a>
    </div>
  );
}
