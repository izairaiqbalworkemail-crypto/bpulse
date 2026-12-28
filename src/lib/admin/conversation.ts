import { customerAddress } from "@/lib/platform/record-scope";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";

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
  | "open"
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
  submissionId?: string,
): Promise<StaffConversation[]> {
  const db = getDb();
  const latest = db.select({
    sender: clientReplies.senderType,
    body: sql<string>`left(${clientReplies.body}, 121)`.as("preview"),
  }).from(clientReplies)
    .where(eq(clientReplies.submissionId, clientConversations.submissionId))
    .orderBy(desc(clientReplies.createdAt), desc(clientReplies.id)).limit(1).as("latest");
  const rows = await db
    .select({
      submissionId: clientConversations.submissionId,
      clientId: clientConversations.clientId,
      status: clientConversations.status,
      lastMessageAt: clientConversations.lastMessageAt,
      requestType: submissions.type,
      clientEmail: workspaceClients.email,
      clientName: workspaceClients.displayName,
      sender: latest.sender,
      preview: latest.body,
      unread: sql<number>`(select count(*)::int from ${clientReplies}
        where ${clientReplies.submissionId} = ${clientConversations.submissionId}
          and ${clientReplies.senderType} = 'client' and ${clientReplies.readAt} is null)`,
    })
    .from(clientConversations)
    .innerJoin(submissions, eq(submissions.id, clientConversations.submissionId))
    .innerJoin(workspaceClients, eq(workspaceClients.id, clientConversations.clientId))
    .leftJoinLateral(latest, sql`true`)
    .where(and(customerAddress(workspaceClients.email), submissionId ? eq(clientConversations.submissionId, submissionId) : undefined))
    .orderBy(desc(clientConversations.updatedAt));
  const all: StaffConversation[] = rows.map((row) => {
    const sender = row.sender === "studio" || row.sender === "client" ? row.sender : null;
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
      lastBody: row.preview,
      unread: row.unread,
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
  return filter === "open" ? all.filter(row => row.status === "open") : all;
}

/** One conversation with its full message history, for the staff detail view. */
export async function getStaffConversation(
  submissionId: string,
): Promise<{ conversation: StaffConversation; messages: ConversationMessage[] } | null> {
  const [conversation] = await listStaffConversations("all", submissionId);
  if (!conversation) return null;
  const messages = await listConversation(conversation.clientId, submissionId);
  return { conversation, messages };
}

/** Mark the client's messages read by staff. */
export async function markStaffRead(submissionId: string, ids: string[]): Promise<void> {
  if (!ids.length) return;
  await getDb()
    .update(clientReplies)
    .set({ readAt: sql`now()` })
    .where(
      and(
        eq(clientReplies.submissionId, submissionId),
        eq(clientReplies.senderType, "client"),
        isNull(clientReplies.readAt),
        inArray(clientReplies.id, ids),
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
    .innerJoin(workspaceClients, eq(workspaceClients.id, clientReplies.clientId))
    .where(and(customerAddress(workspaceClients.email), eq(clientReplies.senderType, "client"), isNull(clientReplies.readAt)));
  return row?.unread ?? 0;
}
