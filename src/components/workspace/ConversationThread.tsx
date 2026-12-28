import { formatDay, formatTime } from "@/lib/workspace/format";
import type { ConversationMessage } from "@/lib/workspace/conversation";
import styles from "@/app/workspace/workspace.module.css";

/**
 * The request conversation as a flat, chronological timeline — not chat
 * bubbles. Each message names its sender and time; a date rule divides days.
 * `unreadIds` is the snapshot taken before this view marked the thread read,
 * so "New" still shows on the messages that arrived since the last visit.
 */
export function ConversationThread({
  messages,
  unreadIds,
}: {
  messages: ConversationMessage[];
  unreadIds: Set<string>;
}) {
  if (!messages.length) {
    return (
      <p className={styles.threadEmpty}>
        No messages yet. Send the first message below. The studio replies here.
      </p>
    );
  }

  return (
    <ol className={styles.thread}>
      {messages.map((message, index) => {
        const date = formatDay(message.createdAt);
        const showDate = index === 0 || formatDay(messages[index - 1].createdAt) !== date;
        const mine = message.senderType === "client";
        const unread = !mine && unreadIds.has(message.id);
        return (
          <li key={message.id}>
            {showDate ? <p className={styles.threadDate}>{date}</p> : null}
            <article data-unread={unread ? message.id : undefined} className={`${styles.message} ${mine ? styles.messageMine : styles.messageStudio}`}>
              <p className={styles.messageMeta}>
                <span className={styles.messageSender}>{mine ? "You" : "The studio"}</span>
                <time className={styles.messageTime} dateTime={message.createdAt}>
                  {formatTime(message.createdAt)}
                </time>
                {unread ? <span className={styles.messageNew}>New</span> : null}
              </p>
              {message.subject ? <p className={styles.messageSubject}>{message.subject}</p> : null}
              <p className={styles.messageBody}>{message.body}</p>
            </article>
          </li>
        );
      })}
      <li id="conversation-end" aria-hidden="true" />
    </ol>
  );
}
