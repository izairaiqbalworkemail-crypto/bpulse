import type { ReactNode } from "react";

import styles from "@/app/admin/admin.module.css";

/** The one page header. Every operations page uses it, so they align. */
export function AdminPageHead({
  eyebrow,
  title,
  lede,
  actions,
}: Readonly<{ eyebrow: string; title: string; lede?: string; actions?: ReactNode }>) {
  return (
    <header className={styles.head}>
      <div className={styles.headText}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 className={styles.title}>{title}</h1>
        {lede ? <p className={styles.lede}>{lede}</p> : null}
      </div>
      {actions ? <div className={styles.headActions}>{actions}</div> : null}
    </header>
  );
}
