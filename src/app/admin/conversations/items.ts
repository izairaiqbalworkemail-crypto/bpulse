import type { StaffConversation } from "@/lib/admin/conversation";
import { messagePreview } from "@/lib/workspace/message-preview";
import { timeAgo } from "@/lib/workspace/format";
export function staffItems(rows: StaffConversation[]) {
  return rows.map((row) => ({
    id: row.submissionId,
    title: row.clientName || row.clientEmail,
    reference: row.reference,
    context: [row.requestType, row.clientName && row.clientEmail]
      .filter(Boolean)
      .join(" · "),
    status:
      row.status === "resolved"
        ? "Resolved"
        : row.awaiting === "studio"
          ? "Awaiting studio"
          : row.awaiting === "client"
            ? "Awaiting client"
            : "Open",
    preview: row.lastBody
      ? (row.lastSenderType === "client" ? "Client · " : "Studio · ") +
        messagePreview(row.lastBody)
      : "No messages yet.",
    date: row.lastMessageAt ? timeAgo(row.lastMessageAt) : "",
    unread: row.unread,
  }));
}
