"use client";

import styles from "./workspace.module.css";

export default function WorkspaceError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className={styles.empty}>
      <h2 className={styles.emptyTitle}>We couldn’t load your workspace.</h2>
      <p className={styles.emptyBody}>
        Nothing has been lost. This is usually a temporary connection problem — try again, or
        write to the studio if it persists.
      </p>
      <button type="button" className={styles.primary} onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
