import Link from "next/link";
import type { Price } from "./data";
import s from "./p3.module.css";

/** Pieces shared by the server and client halves of the pricing remake. */

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

function figures(value: string) {
  return value.split(/\s+to\s+/).map((part, index) => (
    <span key={part} className={s.fig}>
      {index > 0 ? <span className={s.to}>to </span> : null}
      {part}
    </span>
  ));
}

/**
 * A price. While the launch offer runs the published price is struck beside
 * the offer price, and a screen reader hears "Published price X, launch
 * offer price Y". Otherwise only the published price renders.
 */
export function PriceTag({ price, className }: Readonly<{ price: Price; className?: string }>) {
  return (
    <span className={cx(s.price, className)} data-long={price.long ? "" : undefined}>
      {price.was ? (
        <span className={s.was}>
          <span className="bp-sr">Published price </span>
          <s>{price.was}</s>
          <span className="bp-sr">, launch offer price </span>
        </span>
      ) : null}
      <span className={s.now}>
        {figures(price.now)}
        {price.per ? <span className={s.per}> {price.per}</span> : null}
      </span>
    </span>
  );
}

export function Tick() {
  return (
    <svg className={s.tick} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="12" fill="currentColor" opacity="0.16" />
      <path
        d="m7 12.500 3.200 3.200L17 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.400"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Arrow() {
  return (
    <span className={s.arrow} aria-hidden="true">
      →
    </span>
  );
}

/** The one action. Opens the owner's scheduling link when it is set. */
export function BookLink({
  href,
  external,
  label,
  className,
  id,
}: Readonly<{ href: string; external: boolean; label: string; className?: string; id?: string }>) {
  const inner = (
    <>
      {label}
      <span className="bp-btn-arrow" aria-hidden="true">
        →
      </span>
    </>
  );
  const classes = cx("bp-btn", className);
  return external ? (
    <a id={id} href={href} className={classes} target="_blank" rel="noopener noreferrer">
      {inner}
    </a>
  ) : (
    <Link id={id} href={href} className={classes}>
      {inner}
    </Link>
  );
}
