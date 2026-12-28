"use client";

import { useEffect } from "react";

import styles from "./admin.module.css";

/**
 * A failed operations page says what failed and offers a retry. It never shows
 * a zero or an empty table, because an unavailable database is not an empty
 * queue.
 */
export default function AdminError({
  error,
  reset,
}: Readonly<{ error: Error; reset: () => void }>) {
  useEffect(() => {
    console.error("[admin] page failed", { message: error.message });
  }, [error]);

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <div className={styles.empty} role="alert">
          <p className={styles.emptyTitle}>This view could not load</p>
          <p className={styles.emptyBody}>
            The database did not answer, so nothing on this page is a real number. No figure here is
            zero — the data is unavailable.
          </p>
          <div style={{ marginTop: 12 }}>
            <button type="button" className={styles.button} onClick={reset}>
              Try again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
