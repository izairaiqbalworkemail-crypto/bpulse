import type { ReactNode } from "react";
import Link from "next/link";
import { LegalIndex, type LegalIndexItem } from "@/components/legal/LegalIndex";
import { LegalJump } from "@/components/legal/legal-ui";
import { Trail, type TrailItem } from "@/components/Trail";

/**
 * The shared reading layout: a compact head, a section index
 * that stays beside the text on a wide screen, and a comfortable measure.
 * Security, notices, the register and every legal document are set in it.
 */
export function ReadingHead({
  label,
  title,
  lede,
  trail,
  trailPath,
  children,
}: Readonly<{
  label: string;
  title: ReactNode;
  lede?: ReactNode;
  /** The visible trail and its BreadcrumbList markup, when the page has one. */
  trail?: TrailItem[];
  /** Canonical path of the current page, used in BreadcrumbList markup. */
  trailPath?: string;
  /** Kept so existing callers compile; every title is set at one size now. */
  long?: boolean;
  /** Status statements and document facts, under the title. */
  children?: ReactNode;
}>) {
  return (
    <header className="bp-shell bps-read-head">
      {trail ? <Trail items={trail} path={trailPath} /> : null}
      <p className="bp-label">{label}</p>
      <h1 className="bps-h1">{title}</h1>
      {lede ? <p className="bps-read-lede">{lede}</p> : null}
      {children}
    </header>
  );
}

/** A status statement, said once and loudly. The words are passed through unchanged. */
export function ReadingNotice({
  children,
  more,
}: Readonly<{ children: ReactNode; more?: ReactNode }>) {
  return (
    <div className="bps-notice" role="note">
      <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <circle cx="10" cy="10" r="9" />
        <path d="M10 5.6v5.2M10 13.9v.4" />
      </svg>
      <div>
        <p className="bps-notice-say">{children}</p>
        {more ? <p className="bps-notice-more">{more}</p> : null}
      </div>
    </div>
  );
}

export function ReadingBody({
  index,
  children,
  print = false,
}: Readonly<{
  index: readonly LegalIndexItem[];
  children: ReactNode;
  print?: boolean;
}>) {
  return (
    <div className="bp-shell bps-read">
      <LegalIndex items={index} />
      <article className={print ? "bps-article legal-print" : "bps-article"}>
        <LegalJump items={index} />
        {children}
      </article>
    </div>
  );
}

export function ReadingSection({
  id,
  n,
  title,
  small = false,
  children,
}: Readonly<{
  id: string;
  n?: string;
  title: ReactNode;
  small?: boolean;
  children: ReactNode;
}>) {
  return (
    <section id={id} className="bps-sec">
      {n ? <p className="bps-sec-kicker">{n}</p> : null}
      <h2 className={`bps-sec-title${small ? " is-small" : ""}`}>{title}</h2>
      {children}
    </section>
  );
}

/** Where a reading page hands the reader on. */
export function ReadingNext({
  line,
  children,
}: Readonly<{ line: ReactNode; children?: ReactNode }>) {
  return (
    <aside className="bp-shell bps-next">
      <div className="bps-next-card">
        <p className="bps-next-say">{line}</p>
        <div className="bps-next-go">
          {children ?? (
            <>
              <Link href="/start" className="bp-btn bp-btn-pulse">
                Start a project
                <span className="bp-btn-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
              <Link href="/contact" className="bp-link">
                Write to the studio
              </Link>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
