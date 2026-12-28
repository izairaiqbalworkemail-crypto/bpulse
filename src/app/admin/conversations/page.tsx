import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import {
  listStaffConversations,
  type ConversationFilter,
  type StaffConversation,
} from "@/lib/admin/conversation";
import { timeAgo } from "@/lib/workspace/format";

import styles from "@/app/admin/admin.module.css";

export const dynamic = "force-dynamic";

const filters: { id: ConversationFilter; label: string }[] = [
  { id: "awaiting_studio", label: "Awaiting studio" },
  { id: "awaiting_client", label: "Awaiting client" },
  { id: "open", label: "Open" },
  { id: "unread", label: "Unread" },
  { id: "resolved", label: "Resolved" },
  { id: "all", label: "All" },
];

function filterRows(rows: StaffConversation[], filter: ConversationFilter): StaffConversation[] {
  if (filter === "open") return rows.filter(row => row.status === "open");
  if (filter === "unread") return rows.filter((row) => row.unread > 0);
  if (filter === "awaiting_studio") {
    return rows.filter((row) => row.status === "open" && row.awaiting === "studio");
  }
  if (filter === "awaiting_client") {
    return rows.filter((row) => row.status === "open" && row.awaiting === "client");
  }
  if (filter === "resolved") return rows.filter((row) => row.status === "resolved");
  return rows;
}

function preview(body: string | null): string {
  if (!body) return "No messages yet.";
  const clean = body.replace(/\s+/g, " ").trim();
  return clean.length > 120 ? clean.slice(0, 120) + "…" : clean;
}

export default async function ConversationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const filter = ((await searchParams).filter ?? "awaiting_studio") as ConversationFilter;
  const all = await listStaffConversations();
  const rows = filterRows(all, filter);

  const counts: Record<ConversationFilter, number> = {
    all: all.length,
    open: all.filter(row => row.status === "open").length,
    unread: all.filter((row) => row.unread > 0).length,
    awaiting_studio: all.filter((row) => row.status === "open" && row.awaiting === "studio").length,
    awaiting_client: all.filter((row) => row.status === "open" && row.awaiting === "client").length,
    resolved: all.filter((row) => row.status === "resolved").length,
  };

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Conversations"
        lede="Every client message and studio reply, by request. Open one to read the thread, reply, and mark it resolved."
        actions={<span className={styles.sectionNote}>{counts.unread} unread</span>}
      />

      <nav className={styles.filters} aria-label="Conversation filters">
        {filters.map((item) => (
          <Link
            key={item.id}
            href={`/admin/conversations?filter=${item.id}`}
            className={filter === item.id ? styles.button : styles.buttonQuiet}
            aria-current={filter === item.id ? "page" : undefined}
          >
            {item.label} ({counts[item.id]})
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>Nothing in this view</p>
          <p className={styles.emptyBody}>
            Conversations appear as soon as a client or the studio writes on a request.
          </p>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Client</th>
                <th scope="col">Request</th>
                <th scope="col">Last message</th>
                <th scope="col">State</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.submissionId}>
                  <td>
                    <Link className={styles.link} href={`/admin/conversations/${row.submissionId}`}>
                      <span className={styles.cellStrong}>
                        {row.clientName ?? row.clientEmail}
                      </span>
                    </Link>
                    <div className={styles.cellMono}>{row.clientEmail}</div>
                  </td>
                  <td className={styles.cellMono}>
                    {row.reference}
                    <div className={styles.cellMute}>{row.requestType}</div>
                  </td>
                  <td>
                    <span className={styles.cellMute}>
                      {row.lastSenderType === "client"
                        ? "Client"
                        : row.lastSenderType === "studio"
                          ? "Studio"
                          : ""}
                      {row.lastSenderType ? " · " : ""}
                    </span>
                    {preview(row.lastBody)}
                  </td>
                  <td className={styles.cellTight}>
                    {row.status === "resolved" ? (
                      <span className={styles.badge}>Resolved</span>
                    ) : row.unread ? (
                      <span className={`${styles.badge} ${styles.badgeHot}`}>{row.unread} unread</span>
                    ) : (
                      <span className={`${styles.badge} ${styles.badgeQuiet}`}>Open</span>
                    )}
                  </td>
                  <td className={styles.cellTight}>
                    {row.lastMessageAt ? timeAgo(row.lastMessageAt) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
