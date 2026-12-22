import type { ReactNode } from "react";
import Link from "next/link";
import { cta } from "@/config/site";

type PageHeroProps = {
  kicker: string;
  title: ReactNode;
  dek?: ReactNode;
  actionHref?: string;
  actionLabel?: string;
  hideAction?: boolean;
  /** Kept so existing pages do not break. Unused. */
  cut?: string;
};

/**
 * The opening of every interior page: a label, a very large title, one
 * paragraph and one action. Same frame as the homepage, on the same ground.
 */
export function PageHero({
  kicker,
  title,
  dek,
  actionHref = cta.href,
  actionLabel,
  hideAction = false,
}: Readonly<PageHeroProps>) {
  const label = actionLabel ?? cta.label;

  return (
    <section className="bp-page bp-pagehead" aria-labelledby="page-hero-heading">
      <div className="bp-shell bp-page-hero">
        <p className="bp-label">{kicker}</p>
        <h1 id="page-hero-heading" className="bp-page-title">
          <span className="bp-page-title-in">{title}</span>
        </h1>
        {dek || !hideAction ? (
          <div className="bp-page-lede">
            {dek ? <p>{dek}</p> : null}
            {hideAction ? null : (
              <Link href={actionHref} className="bp-btn bp-btn-pulse bp-page-action">
                {label}
                <span className="bp-btn-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
