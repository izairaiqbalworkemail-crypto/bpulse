import Link from "next/link";
import { formatDateTime } from "@/lib/workspace/format";
import { currentClient } from "@/lib/workspace/security";
import { getNotificationCentre } from "@/lib/platform/queries";
import { NotificationList } from "@/components/workspace/NotificationList";
import Access from "../Access";
import shell from "../workspace.module.css";
import styles from "./notifications.module.css";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const client = await currentClient();
  if (!client) return <Access />;

  const { notifications } = await getNotificationCentre(client.id);

  return (
    <div className={styles.centre}>
      <header className={styles.header}>
        <h1 className={shell.pageTitle}>Notifications</h1>
        <Link href="/workspace/account#preferences">Email preferences</Link>
      </header>
      <NotificationList
        notifications={notifications.map((item) => ({
          id: item.id,
          kind: item.kind,
          title: item.title,
          body: item.body,
          href: item.href,
          readAt: item.readAt ? item.readAt.toISOString() : null,
          delivery: item.delivery,
          createdAt: item.createdAt.toISOString(),
          createdLabel: formatDateTime(item.createdAt),
        }))}
      />
    </div>
  );
}
