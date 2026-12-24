import Link from "next/link";
import type { ReactNode } from "react";
import s from "./people.module.css";

/** The slim bar that keeps the primary action in reach on a phone. */
export function ActionBar({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children?: ReactNode;
}) {
  return (
    <div className={s.bar}>
      {children}
      <Link href={href} className={s.barGo}>
        {label} <Arrow />
      </Link>
    </div>
  );
}

export function Arrow() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className={s.arrow}>
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}
