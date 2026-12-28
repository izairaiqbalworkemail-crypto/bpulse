import { Logo } from "@/components/Logo";
import { formatDay } from "@/lib/workspace/format";
import styles from "@/app/workspace/workspace.module.css";

export type ReplyView = { id: string; subject: string; body: string; createdAt: string };

/** The most recent letter, shown inside the current-work panel. */
export function LetterPreview({ reply }: { reply: ReplyView }) {
  return (
    <div className={styles.letterPreview}>
      <p className={styles.letterStamp}>
        <span className={styles.letterHead}>
          <Logo className={styles.letterMark} />
          From the studio
        </span>
        <span>{formatDay(reply.createdAt)}</span>
      </p>
      <p className={styles.letterSubject}>{reply.subject}</p>
      <p className={styles.letterBody}>{reply.body}</p>
    </div>
  );
}

/**
 * The conversation as a real timeline: the request arriving, then every letter
 * the studio has published. No invented milestones, no progress percentages.
 */
export function Conversation({
  submittedAt,
  replies,
}: {
  submittedAt: string;
  replies: ReplyView[];
}) {
  const lastReply = replies.length - 1;
  return (
    <ol className={styles.timelineList}>
      <li className={`${styles.timelineItem} ${replies.length === 0 ? styles["is-now"] : ""}`}>
        <p className={styles.timelineDate}>{formatDay(submittedAt)}</p>
        <p className={styles.timelineTitle}>Request received</p>
        <p className={styles.timelineBody}>Your request reached the studio.</p>
      </li>
      {replies.map((reply, index) => (
        <li
          key={reply.id}
          className={`${styles.timelineItem} ${index === lastReply ? styles["is-now"] : ""}`}
        >
          <p className={styles.timelineDate}>
            {formatDay(reply.createdAt)} · Letter from the studio
          </p>
          <p className={styles.timelineTitle}>{reply.subject}</p>
          <p className={styles.timelineBody}>{reply.body}</p>
        </li>
      ))}
    </ol>
  );
}

export function EmptyLetters() {
  return (
    <p className={styles.emptyLetters}>
      No letters yet. When the studio writes, it appears here and in your inbox.
    </p>
  );
}
