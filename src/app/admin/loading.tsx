import styles from "./login/access.module.css";
export default function Loading() {
  return (
    <div role="status" className={styles.body}>
      <p>Loading studio…</p>
      <div className={styles.progress} />
    </div>
  );
}
