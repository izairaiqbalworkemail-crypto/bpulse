import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { clientReplies } from "@/lib/db/schema";
import { clientUnreadBySubmission } from "@/lib/workspace/conversation";
import { formatDay } from "@/lib/workspace/format";
import { messagePreview } from "@/lib/workspace/message-preview";
import { listSubmissionRows, readRequests } from "@/lib/workspace/projection";

export async function requestItems(clientId: string,before?:string) {
  const rows = await listSubmissionRows(clientId, 100, 0,before);
  if (!rows.length) return [];
  const [requests, latest, unread] = await Promise.all([
    readRequests(clientId, rows),
    getDb()
      .selectDistinctOn([clientReplies.submissionId], {
        id: clientReplies.submissionId,
        sender: clientReplies.senderType,
        body: clientReplies.body,
        date: clientReplies.createdAt,
      })
      .from(clientReplies)
      .where(
        and(
          eq(clientReplies.clientId, clientId),
          inArray(
            clientReplies.submissionId,
            rows.map((row) => row.id)
          )
        )
      )
      .orderBy(
        clientReplies.submissionId,
        desc(clientReplies.createdAt),
        desc(clientReplies.id)
      ),
    clientUnreadBySubmission(clientId),
  ]);
  const byRequest = new Map(latest.map((reply) => [reply.id, reply]));
  return requests
    .map((view) => {
      const last = byRequest.get(view.id);
      const updated = last?.date.toISOString() ?? view.createdAt;
      return {
        updated, pageEnd:rows.at(-1)?.id,
        open: !["closed", "completed", "archived"].includes(view.status),
        id: view.id,
        title: view.title,
        reference: view.reference,
        context: view.representativeName ?? "Studio",
        date: formatDay(updated),
        status: view.line.label,
        stale: !view.sync.fresh || view.sync.state==="failed",
        needsReply: view.status === "awaiting_client",
        unread: unread.get(view.id) ?? 0,
        preview: last
          ? (last.sender === "client" ? "You · " : "Studio · ") +
            messagePreview(last.body)
          : view.line.next,
      };
    })
    .sort((a, b) => b.updated.localeCompare(a.updated));
}
