"use client";

import { useState, type ReactNode } from "react";
import s from "./t5.module.css";

/**
 * Holds back whatever is marked `data-extra` inside it until asked. Without
 * scripts the page's own style shows everything.
 */
export function Reveal({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div data-open={open || undefined} className={s.reveal}>
      {children}
      <button
        type="button"
        className={s.toggle}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Show fewer" : label}
      </button>
    </div>
  );
}
