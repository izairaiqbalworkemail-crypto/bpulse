import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientConversations,
  clientReplies,
  submissions,
  workspaceClients,
} from "@/lib/db/schema";
import { reference } from "@/lib/workspace/projection";
import { listConversation, type ConversationMessage } from "@/lib/workspace/conversation";

export type ConversationStatus = "open" | "resolved";
export type Awaiting = "studio" | "client" | "none";

export type StaffConversation = {
  submissionId: string;
  clientId: string;
  reference: string;
  requestType: string;
  clientEmail: string;
  clientName: string | null;
  status: ConversationStatus;
  lastMessageAt: string | null;
  lastSenderType: "studio" | "client" | null;
  /** A short preview of the last message, for the inbox list only. */
  lastBody: string | null;
  unread: number;
  /** Whose move it is: a client message awaits the studio, and vice versa. */
  awaiting: Awaiting;
};

export type ConversationFilter =
  | "all"
  | "unread"
  | "awaiting_studio"
  | "awaiting_client"
  | "resolved";

/**
 * The staff conversation inbox. One row per request that has a conversation,
 * with unread counts derived from read_at (never stored, so they cannot drift)
 * and whose move it is derived from the last sender.
 */
export async function listStaffConversations(
  filter: ConversationFilter = "all",
  limit = 200,
): Promise<StaffConversation[]> {
  const db = getDb();
  const rows = await db
    .select({
      submissionId: clientConversations.submissionId,
      clientId: clientConversations.clientId,
      status: clientConversations.status,
      lastMessageAt: clientConversations.lastMessageAt,
      requestType: submissions.type,
      clientEmail: workspaceClients.email,
      clientName: workspaceClients.displayName,
    })
    .from(clientConversations)
    .innerJoin(submissions, eq(submissions.id, clientConversations.submissionId))
    .innerJoin(workspaceClients, eq(workspaceClients.id, clientConversations.clientId))
    .orderBy(desc(clientConversations.updatedAt))
    .limit(limit);

  const ids = rows.map((row) => row.submissionId);
  const messages = ids.length
    ? await db
        .select({
          submissionId: clientReplies.submissionId,
          senderType: clientReplies.senderType,
          body: clientReplies.body,
          readAt: clientReplies.readAt,
        })
        .from(clientReplies)
        .where(inArray(clientReplies.submissionId, ids))
        .orderBy(asc(clientReplies.createdAt), asc(clientReplies.id))
    : [];

  const last = new Map<string, (typeof messages)[number]>();
  const unread = new Map<string, number>();
  for (const message of messages) {
    last.set(message.submissionId, message);
    if (message.senderType === "client" && !message.readAt) {
      unread.set(message.submissionId, (unread.get(message.submissionId) ?? 0) + 1);
    }
  }

  const all: StaffConversation[] = rows.map((row) => {
    const latest = last.get(row.submissionId);
    const sender =
      latest === undefined ? null : latest.senderType === "client" ? "client" : "studio";
    return {
      submissionId: row.submissionId,
      clientId: row.clientId,
      reference: reference(row.submissionId),
      requestType: row.requestType,
      clientEmail: row.clientEmail,
      clientName: row.clientName,
      status: row.status === "resolved" ? "resolved" : "open",
      lastMessageAt: row.lastMessageAt ? row.lastMessageAt.toISOString() : null,
      lastSenderType: sender,
      lastBody: latest?.body ?? null,
      unread: unread.get(row.submissionId) ?? 0,
      awaiting: sender === "client" ? "studio" : sender === "studio" ? "client" : "none",
    };
  });

  if (filter === "unread") return all.filter((row) => row.unread > 0);
  if (filter === "awaiting_studio") {
    return all.filter((row) => row.status === "open" && row.awaiting === "studio");
  }
  if (filter === "awaiting_client") {
    return all.filter((row) => row.status === "open" && row.awaiting === "client");
  }
  if (filter === "resolved") return all.filter((row) => row.status === "resolved");
  return all;
}

/** One conversation with its full message history, for the staff detail view. */
export async function getStaffConversation(
  submissionId: string,
): Promise<{ conversation: StaffConversation; messages: ConversationMessage[] } | null> {
  const all = await listStaffConversations("all", 500);
  const conversation = all.find((row) => row.submissionId === submissionId);
  if (!conversation) return null;
  const messages = await listConversation(conversation.clientId, submissionId);
  return { conversation, messages };
}

/** Mark the client's messages read by staff. */
export async function markStaffRead(submissionId: string): Promise<void> {
  await getDb()
    .update(clientReplies)
    .set({ readAt: sql`now()` })
    .where(
      and(
        eq(clientReplies.submissionId, submissionId),
        eq(clientReplies.senderType, "client"),
        isNull(clientReplies.readAt),
      ),
    );
}

/** Resolve or reopen a conversation. Returns false when it does not exist. */
export async function setConversationStatus(
  submissionId: string,
  status: ConversationStatus,
): Promise<boolean> {
  const updated = await getDb()
    .update(clientConversations)
    .set({ status, updatedAt: sql`now()` })
    .where(eq(clientConversations.submissionId, submissionId))
    .returning({ id: clientConversations.submissionId });
  return updated.length > 0;
}

/** Client messages no member of staff has read yet. */
export async function staffUnreadTotal(): Promise<number> {
  const [row] = await getDb()
    .select({ unread: sql<number>`count(*)::int` })
    .from(clientReplies)
    .where(and(eq(clientReplies.senderType, "client"), isNull(clientReplies.readAt)));
  return row?.unread ?? 0;
}
