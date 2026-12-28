import { currentClient } from "@/lib/workspace/security";
import { getNotificationCentre } from "@/lib/platform/queries";
import { NotificationList } from "@/components/workspace/NotificationList";
import Access from "../Access";
import styles from "../workspace.module.css";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const client = await currentClient();
  if (!client) return <Access />;

  const { notifications } = await getNotificationCentre(client.id);

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <p className={styles.eyebrow}>Notifications</p>
          <h1 className={styles.pageTitle}>What has happened</h1>
          <p className={styles.pageSub}>
            Messages, published updates and deliveries, newest first.
          </p>
        </div>
      </div>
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
        }))}
      />
    </>
  );
}
