"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { markNotificationsRead } from "@/lib/platform/client-actions";
import { formatDateTime } from "@/lib/workspace/format";
import styles from "@/app/workspace/workspace.module.css";

type Notification = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  readAt: string | null;
  delivery: string;
  createdAt: string;
};

const KIND_LABEL: Record<string, string> = {
  message: "Message",
  update: "Update",
  deliverable: "Delivery",
  approval: "Approval",
  changes_requested: "Changes",
  milestone: "Milestone",
  decision: "Decision",
  security: "Security",
  account: "Account",
};

export function NotificationList({ notifications }: { notifications: Notification[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const unread = notifications.filter((item) => !item.readAt);

  function markAll() {
    setError(null);
    startTransition(async () => {
      const result = await markNotificationsRead(unread.map((item) => item.id));
      if (!result.ok) {
        setError("Could not update. Check your connection and try again.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className={styles.notifications}>
      <div className={styles.notificationHead}>
        <p className={styles.listNote}>
          {unread.length
            ? `${unread.length} unread`
            : notifications.length
              ? "You have read everything here."
              : "Nothing yet"}
        </p>
        {unread.length ? (
          <button type="button" className={styles.buttonQuiet} onClick={markAll} disabled={pending}>
            {pending ? "Updating…" : "Mark all read"}
          </button>
        ) : null}
      </div>
      {error ? (
        <p className={styles.decisionError} role="alert">
          {error}
        </p>
      ) : null}

      {notifications.length ? (
        <ul className={styles.notificationList}>
          {notifications.map((item) => (
            <li key={item.id} className={`${styles.notificationItem} ${item.readAt ? "" : styles.notificationUnread}`}>
              <div className={styles.notificationTop}>
                <span className={styles.notificationKind}>{KIND_LABEL[item.kind] ?? item.kind}</span>
                <span className={styles.notificationTime}>{formatDateTime(item.createdAt)}</span>
              </div>
              <p className={styles.notificationTitle}>
                {item.href ? (
                  <Link href={item.href}>{item.title}</Link>
                ) : (
                  item.title
                )}
              </p>
              {item.body ? <p className={styles.notificationBody}>{item.body}</p> : null}
              {item.delivery === "failed" ? (
                <p className={styles.notificationMeta}>The email did not arrive. This item is in your workspace.</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <section className={styles.empty}>
          <p className={styles.emptyTitle}>Nothing needs you</p>
          <p className={styles.emptyBody}>
            Messages, published updates and deliveries appear here.
          </p>
        </section>
      )}
    </div>
  );
}
