import { timeAgo } from "@/lib/workspace/format";
import type { SyncHealth } from "@/lib/workspace/projection";
import styles from "@/app/workspace/workspace.module.css";

/**
 * Sync health, kept quieter than the business status. A failed refresh never
 * changes the status line — it only says the detail may be older than usual.
 */
export function SyncNote({ sync }: { sync: SyncHealth }) {
  if (sync.state === "failed") {
    return (
      <p className={`${styles.syncNote} ${styles.syncWarn}`} role="status">
        We couldn’t refresh your delivery details just now. {sync.syncedAt ? "Showing the last confirmed details." : "Your enquiry is saved. Delivery details are awaiting confirmation."}
      </p>
    );
  }
  if (sync.state === "synced" && !sync.fresh && sync.syncedAt) {
    return <p className={styles.syncNote}>Last confirmed {timeAgo(sync.syncedAt)}.</p>;
  }
  return null;
}
