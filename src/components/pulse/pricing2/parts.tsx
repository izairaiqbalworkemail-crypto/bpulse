import type { ReactNode } from "react";
import Link from "next/link";
import { offerText } from "@/content/launch-offer";
import { Fold } from "./client";
import styles from "./p2.module.css";

/**
 * Pieces shared by the pricing page and every engagement page.
 * No price is typed here: each one arrives as the published string and the
 * launch offer is applied by `offerText`.
 */

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

export type Tone = "white" | "mist" | "mint" | "blue" | "ink";

export const toneClass: Record<Tone, string> = {
  white: styles.toneWhite,
  mist: styles.toneMist,
  mint: styles.toneMint,
  blue: styles.toneBlue,
  ink: styles.toneInk,
};

/** The numerals large, the words between them ("to", "per month") small. */
function setPrice(value: string) {
  const per = value.match(/\s+(per month|a month)$/);
  const core = per ? value.slice(0, per.index) : value;
  const parts = core.split(/\s+to\s+/);
  return (
    <>
      {parts.map((part, index) => (
        <span key={part}>
          {index > 0 ? <span className={styles.moneySm}> to </span> : null}
          {part}
        </span>
      ))}
      {per ? <span className={styles.moneySm}> {per[1]}</span> : null}
    </>
  );
}

/**
 * A published price. While the launch offer runs, the published price is
 * struck and the offer price sits beside it; a screen reader hears
 * "Published price X, launch offer price Y". Outside the offer, and for the
 * free Read, only the published price renders.
 */
export function Money({ value, className }: Readonly<{ value: string; className?: string }>) {
  const reduced = offerText(value);
  const long = value.length > 10 ? "" : undefined;
  if (!reduced) {
    return (
      <span className={cx(styles.money, className)} data-long={long}>
        <span className={styles.now}>{setPrice(value)}</span>
      </span>
    );
  }
  return (
    <span className={cx(styles.money, className)} data-long={long}>
      <span className={styles.was}>
        <span className="bp-sr">Published price </span>
        <s>{value}</s>
        <span className="bp-sr">, launch offer price </span>
      </span>
      <span className={styles.now}>{setPrice(reduced)}</span>
    </span>
  );
}

export function Arrow() {
  return <i aria-hidden="true">→</i>;
}

export type Question = { readonly q: string; readonly a: string };

/** Collapsed questions. Pass at most four. */
export function Questions({ items }: Readonly<{ items: readonly Question[] }>) {
  return (
    <div>
      {items.map((item) => (
        <Fold
          key={item.q}
          className={styles.q}
          summaryClassName={styles.qSum}
          bodyClassName={styles.qBody}
          summary={
            <>
              <span>{item.q}</span>
              <span className={styles.mark} aria-hidden="true" />
            </>
          }
        >
          <p>{item.a}</p>
        </Fold>
      ))}
    </div>
  );
}

/** Heading on the left, held in place while the list beside it scrolls. */
export function Split({
  id,
  title,
  line,
  children,
}: Readonly<{ id: string; title: ReactNode; line?: ReactNode; children: ReactNode }>) {
  return (
    <section className={styles.sec} aria-labelledby={id}>
      <div className={cx("bp-shell", styles.split)}>
        <div className={styles.splitLead}>
          <h2 id={id} className={styles.h2}>
            {title}
          </h2>
          {line ? <p className={styles.sub}>{line}</p> : null}
        </div>
        <div>{children}</div>
      </div>
    </section>
  );
}

/** The one closing action, on ink. */
export function Closing({
  id,
  title,
  href,
  label,
}: Readonly<{ id: string; title: ReactNode; href: string; label: string }>) {
  return (
    <section className={cx(styles.band, styles.bandInk, styles.closing)} aria-labelledby={id}>
      <span className={cx(styles.orb, styles.closingOrbA)} aria-hidden="true" />
      <span className={cx(styles.orb, styles.closingOrbB)} aria-hidden="true" />
      <div className={cx("bp-shell", styles.closingGrid)}>
        <h2 id={id} className={styles.closingTitle}>
          {title}
        </h2>
        <Link href={href} className={cx("bp-btn", styles.big, styles.onDark)}>
          {label}
          <span className="bp-btn-arrow" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    </section>
  );
}

/**
 * Without JavaScript the tabs cannot switch, so they are hidden and every
 * panel is laid out in turn. Each panel carries its own heading.
 */
export function NoScriptLayout() {
  return (
    <noscript>
      <style>{`[data-p2-tabs]{display:none!important}[data-p2-panel]{grid-area:auto!important;opacity:1!important;visibility:visible!important;transform:none!important;margin-bottom:16px}`}</style>
    </noscript>
  );
}
