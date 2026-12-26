"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Arrow } from "./bits";
import s from "./MobileBar.module.css";

/**
 * The primary action, kept within thumb reach on small screens: it appears
 * once the hero has scrolled away and leaves when the closing episode, which
 * carries the same action, comes into view.
 */
export function MobileBar({ label, href, note, until }: { label: string; href: string; note: string; until: string }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero-title")?.closest("section");
    const end = document.getElementById(until);
    if (!hero || !end) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      setShown(hero.getBoundingClientRect().bottom < 0 && end.getBoundingClientRect().top > window.innerHeight);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [until]);

  return (
    <div className={s.bar} data-shown={shown || undefined} inert={!shown}>
      <p>{note}</p>
      <Link href={href}>
        {label}
        <Arrow />
      </Link>
    </div>
  );
}
