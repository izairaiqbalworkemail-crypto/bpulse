import type { ReactNode } from "react";
import Link from "next/link";
import styles from "./ProseSection.module.css";

/**
 * A short editorial section: one heading, a few paragraphs and optional
 * links. Used where an index page needs to teach the category rather than
 * only list it. The copy is passed in; nothing is generated here.
 */
export function ProseSection({
  id,
  title,
  children,
  links,
}: {
  id: string;
  title: string;
  children: ReactNode;
  links?: { label: string; href: string }[];
}) {
  return (
    <section className={`bp-shell ${styles.section}`} aria-labelledby={`${id}-title`}>
      <div className={styles.inner}>
        <h2 id={`${id}-title`} className={styles.title}>
          {title}
        </h2>
        <div className={styles.body}>{children}</div>
        {links?.length ? (
          <p className={styles.links}>
            {links.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </p>
        ) : null}
      </div>
    </section>
  );
}