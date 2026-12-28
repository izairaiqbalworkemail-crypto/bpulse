"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Icon, type IconName } from "./Icon";
import { markNotificationsRead } from "@/lib/platform/client-actions";
import styles from "@/app/workspace/notifications/notifications.module.css";

type Notification = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  readAt: string | null;
  delivery: string;
  createdAt: string;
  createdLabel: string;
};

const KIND_ICON: Record<string, IconName> = {
  message: "message",
  update: "updates",
  deliverable: "delivery",
  approval: "check",
  changes_requested: "requests",
  milestone: "roadmap",
  decision: "decisions",
  security: "check",
  account: "account",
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

export function NotificationList({
  notifications,
}: {
  notifications: Notification[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const visible = notifications.filter(
    (n) =>
      filter === "all" || (filter === "unread" ? !n.readAt : n.kind === filter)
  );
  const router = useRouter();
  const unread = notifications.filter((item) => !item.readAt);
  const recentOnly = notifications.length === 100;

  function markRead(ids: string[]) {
    setError(null);
    startTransition(async () => {
      const result = await markNotificationsRead(ids).catch(() => null);
      if (!result?.ok) {
        setError(
          "Couldn’t mark these as read. Check your connection and try again."
        );
        return;
      }
      router.refresh();
    });
  }

  if (!notifications.length)
    return (
      <section className={styles.empty}>
        <Icon name="bell" />
        <h2>No notifications yet</h2>
        <p>
          When your team publishes an update or shares work for review, it will
          appear here.
        </p>
      </section>
    );

  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.actions}>
          <p role="status">
            {recentOnly && "Latest 100 · "}
            {pending
              ? "Updating…"
              : unread.length
                ? `${unread.length} unread`
                : recentOnly
                  ? "None unread here"
                  : "All caught up"}
          </p>
          {unread.length > 0 && (
            <button
              type="button"
              onClick={() => markRead(unread.map((item) => item.id))}
              disabled={pending}
            >
              {recentOnly ? "Mark these as read" : "Mark all read"}
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <label className={styles.filter}>
          Show{" "}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All activity</option>
            <option value="unread">Unread</option>
            {Array.from(new Set(notifications.map((n) => n.kind))).map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k] ?? k}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!visible.length && <p role="status">You’re up to date.</p>}
      <ul className={styles.list}>
        {visible.map((item) => {
          const link = item.href?.startsWith("/workspace/") ? item.href : null;
          return (
            <li key={item.id} data-unread={!item.readAt}>
              <span className={styles.eventIcon}>
                <Icon name={KIND_ICON[item.kind] ?? "bell"} />
              </span>
              <div className={styles.meta}>
                <span>
                  {KIND_LABEL[item.kind] ?? "Workspace"}
                  {item.delivery === "failed" && " · Email delivery failed"}
                </span>
                <time dateTime={item.createdAt}>{item.createdLabel}</time>
              </div>
              <h2>
                {link ? <Link href={link}>{item.title}</Link> : item.title}
              </h2>
              {item.body && <p>{item.body}</p>}
              {!item.readAt && (
                <button
                  type="button"
                  onClick={() => markRead([item.id])}
                  disabled={pending}
                  aria-label={`Mark as read — ${item.title}`}
                >
                  Mark as read
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
