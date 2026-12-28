import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import {
  listStaffConversations,
  type ConversationFilter,
  type StaffConversation,
} from "@/lib/admin/conversation";
import { RequestsList } from "@/components/workspace/RequestsList";
import { staffItems } from "./items";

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

function filterRows(
  rows: StaffConversation[],
  filter: ConversationFilter
): StaffConversation[] {
  if (filter === "open") return rows.filter((row) => row.status === "open");
  if (filter === "unread") return rows.filter((row) => row.unread > 0);
  if (filter === "awaiting_studio") {
    return rows.filter(
      (row) => row.status === "open" && row.awaiting === "studio"
    );
  }
  if (filter === "awaiting_client") {
    return rows.filter(
      (row) => row.status === "open" && row.awaiting === "client"
    );
  }
  if (filter === "resolved")
    return rows.filter((row) => row.status === "resolved");
  return rows;
}

export default async function ConversationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const filter = ((await searchParams).filter ??
    "awaiting_studio") as ConversationFilter;
  const all = await listStaffConversations();
  const rows = filterRows(all, filter);

  const counts: Record<ConversationFilter, number> = {
    all: all.length,
    open: all.filter((row) => row.status === "open").length,
    unread: all.filter((row) => row.unread > 0).length,
    awaiting_studio: all.filter(
      (row) => row.status === "open" && row.awaiting === "studio"
    ).length,
    awaiting_client: all.filter(
      (row) => row.status === "open" && row.awaiting === "client"
    ).length,
    resolved: all.filter((row) => row.status === "resolved").length,
  };

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Conversations"
        lede="Reply to clients and resolve outstanding requests."
        actions={
          <span className={styles.sectionNote}>{counts.unread} unread</span>
        }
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

      <RequestsList
        staff
        items={staffItems(rows)}
        empty={
          all.length
            ? "No conversations in this view. Choose another filter."
            : "Client messages and your replies will appear here."
        }
      />
    </>
  );
}
