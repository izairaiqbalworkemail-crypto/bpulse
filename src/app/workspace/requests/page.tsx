import Link from "next/link";

import { currentClient } from "@/lib/workspace/security";
import { listSubmissionRows, readRequests, withReplyTimes, withUnread } from "@/lib/workspace/projection";
import { listRepliesFor } from "@/lib/workspace/replies";
import { clientUnreadBySubmission } from "@/lib/workspace/conversation";
import { RequestsList } from "@/components/workspace/RequestsList";
import Access from "../Access";
import styles from "../workspace.module.css";

export const dynamic = "force-dynamic";

const filters = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "closed", label: "Closed" },
] as const;

function isOpen(status: string) {
  return !["closed", "completed", "archived"].includes(status);
}

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const filter = (await searchParams).status ?? "all";
  const rows = await listSubmissionRows(client.id, 100, 0);
  const [replies, unread] = await Promise.all([
    listRepliesFor(client.id, rows.map((row) => row.id)),
    clientUnreadBySubmission(client.id),
  ]);
  const views = withUnread(withReplyTimes(await readRequests(client.id, rows), replies), unread);

  const open = views.filter((view) => isOpen(view.status));
  const closed = views.filter((view) => !isOpen(view.status));
  const filtered = filter === "open" ? open : filter === "closed" ? closed : views;

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <p className={styles.eyebrow}>Requests</p>
          <h1 className={styles.pageTitle}>All requests</h1>
          <p className={styles.pageSub}>
            {views.length} total · {open.length} open
          </p>
        </div>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Filter requests">
        {filters.map((item) => {
          const count =
            item.id === "all" ? views.length : item.id === "open" ? open.length : closed.length;
          const active = filter === item.id;
          return (
            <Link
              key={item.id}
              href={"/workspace/requests?status=" + item.id}
              className={`${styles.tab} ${active ? styles.tabActive : ""}`}
              aria-current={active ? "page" : undefined}
            >
              {item.label}
              <span className={styles.tabCount}>{count}</span>
            </Link>
          );
        })}
      </div>

      <section className={styles.panel}>
        <RequestsList
          requests={filtered}
          empty={
            <div className={styles.panelBody}>
              <p className={styles.statusCardEmpty}>
                {filter === "all"
                  ? "No requests yet. Start one and it will appear here."
                  : `No ${filter} requests.`}
              </p>
            </div>
          }
        />
      </section>
    </>
  );
}
