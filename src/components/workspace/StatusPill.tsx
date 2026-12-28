import styles from "@/app/workspace/workspace.module.css";

/** A restrained status pill: one dot, one label, no badge wall. */
export function StatusPill({ status, label }: { status: string; label: string }) {
  const tone = ["active", "qualified", "contacted"].includes(status)
    ? styles["status-active"]
    : status === "paused"
      ? styles["status-attention"]
      : ["closed", "completed", "archived"].includes(status)
        ? styles["status-quiet"]
        : "";
  return (
    <span className={`${styles.status} ${tone}`}>
      <span className={styles.statusDot} aria-hidden="true" />
      {label}
    </span>
  );
}
