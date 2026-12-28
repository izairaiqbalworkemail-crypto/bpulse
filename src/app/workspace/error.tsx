"use client";

import styles from "./workspace.module.css";

export default function WorkspaceError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className={styles.desk}>
      <div className={styles.row}>
        <p className={styles.label}>Your workspace</p>
      </div>
      <div className={styles.empty}>
        <h2>We couldn’t load your requests.</h2>
        <p>
          Nothing has been lost. This is usually a temporary connection problem — try
          again, or write to the studio if it persists.
        </p>
        <button type="button" className={styles.primary} onClick={() => reset()}>
          Try again
        </button>
        <p>
          <a href="mailto:contact@bpulse.dev">Contact the studio</a>
        </p>
      </div>
    </section>
  );
}
