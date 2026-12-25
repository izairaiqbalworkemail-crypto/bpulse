"use client";

import { useEffect, useState } from "react";
import { PRIMARY_ACTION } from "../landing2/journeys";
import s from "./StickyAction.module.css";

/** A slim action for small screens, shown between the first screen and the form. */
export function StickyAction({ note }: { note: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const hero = document.getElementById("v3-hero");
    const form = document.getElementById("start");
    if (!hero || !form || !("IntersectionObserver" in window)) return;
    const visible = new Map<Element, boolean>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) visible.set(entry.target, entry.isIntersecting);
      setShown(visible.size === 2 && !visible.get(hero) && !visible.get(form));
    });
    observer.observe(hero);
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={s.bar} data-shown={shown || undefined} inert={!shown}>
      <span>{note}</span>
      <a href="#start">{PRIMARY_ACTION}</a>
    </div>
  );
}
