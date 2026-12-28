import styles from "@/app/workspace/workspace.module.css";

/**
 * Reply from the portal. It opens the client's own mail client with the
 * reference in the subject, so the thread stays in email and the studio keeps
 * one channel. No new message store, no fake "sent" state.
 */
export function ReplyAction({
  to,
  reference,
  title,
  variant = "quiet",
}: {
  to: string;
  reference: string;
  title: string;
  variant?: "quiet" | "primary";
}) {
  const subject = `Re: ${reference} — ${title}`;
  const href = `mailto:${to}?subject=${encodeURIComponent(subject)}`;
  const className = variant === "primary" ? styles.primary : styles.quiet;
  return (
    <a className={className} href={href}>
      Reply to the studio <span className={styles.arrow} aria-hidden="true">→</span>
    </a>
  );
}
