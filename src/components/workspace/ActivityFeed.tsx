import Link from "next/link";

import { timeAgo } from "@/lib/workspace/format";
import type { ActivityEvent } from "@/lib/workspace/projection";
import styles from "@/app/workspace/workspace.module.css";

/** Real events across the client's requests, newest first. */
export function ActivityFeed({ events }: { events: ActivityEvent[] }) {
  if (!events.length) return <p className={styles.feedEmpty}>No activity yet.</p>;
  return (
    <ul className={styles.feed}>
      {events.map((event) => (
        <li key={event.id} className={styles.feedItem}>
          <span className={styles.feedDot} aria-hidden="true" />
          <span className={styles.feedBody}>
            <Link className={styles.feedTitle} href={event.href}>
              {event.title}
            </Link>
            <span className={styles.feedMeta}>
              {event.meta} · {timeAgo(event.at)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
