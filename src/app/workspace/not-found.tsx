import Link from "next/link";

import styles from "./workspace.module.css";

/** A request that is not the client's is simply not found — never a 403. */
export default function WorkspaceNotFound() {
  return (
    <div className={styles.empty}>
      <h2 className={styles.emptyTitle}>That request isn’t on your workspace.</h2>
      <p className={styles.emptyBody}>
        It may belong to another account, or the link may be out of date. Nothing has been lost.
      </p>
      <Link className={styles.primary} href="/workspace">
        Back to your workspace
      </Link>
    </div>
  );
}
