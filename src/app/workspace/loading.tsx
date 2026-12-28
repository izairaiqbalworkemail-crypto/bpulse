import styles from "./workspace.module.css";

/** A skeleton that matches the portal layout, so navigation feels instant. */
export default function WorkspaceLoading() {
  return (
    <div className={styles.skeleton} aria-busy="true" aria-live="polite">
      <div className={`${styles.skelLine} ${styles.skelTitle}`} />
      <div className={styles.skelLine} style={{ width: "28%" }} />
      <div className={styles.skelCard} />
      <span className={styles.srOnly}>Loading your workspace…</span>
    </div>
  );
}
