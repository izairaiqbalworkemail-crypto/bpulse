import styles from "./workspace.module.css";

/** A quiet loading shell: no placeholder rows that could be mistaken for data. */
export default function WorkspaceLoading() {
  return (
    <section className={styles.desk} aria-busy="true" aria-live="polite">
      <div className={styles.row}>
        <p className={styles.label}>Your workspace</p>
      </div>
      <div className={styles.row}>
        <h1>Your requests</h1>
      </div>
      <p className={styles.note}>Loading your requests…</p>
    </section>
  );
}
