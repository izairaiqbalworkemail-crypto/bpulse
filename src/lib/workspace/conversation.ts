import {permittedThread} from "@/lib/workspace/thread-access";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientConversations,
  clientReplies,
  submissions, messageDrafts,
} from "@/lib/db/schema";

export type ConversationMessage = {
  saved?: boolean;
  acknowledged?: boolean;
  replyTo?: string | null;
  id: string;
  submissionId: string;
  senderType: "studio" | "client";
  /** The sender's identity: a staff email or the client email. Not for client display. */
  author: string;
  subject: string | null;
  body: string;
  createdAt: string;
  readAt: string | null;
  delivery: string;
};

const columns = {
  saved: clientReplies.saved,
  acknowledged: clientReplies.acknowledged,
  replyTo: clientReplies.replyTo,
  id: clientReplies.id,
  submissionId: clientReplies.submissionId,
  senderType: clientReplies.senderType,
  author: clientReplies.author,
  subject: clientReplies.subject,
  body: clientReplies.body,
  createdAt: clientReplies.createdAt,
  readAt: clientReplies.readAt,
  delivery: clientReplies.delivery,
};

type MessageRow = {
  saved: boolean;
  acknowledged: boolean;
  replyTo: string | null;
  id: string;
  submissionId: string;
  senderType: string;
  author: string;
  subject: string | null;
  body: string;
  createdAt: Date;
  readAt: Date | null;
  delivery: string;
};

function toMessage(row: MessageRow): ConversationMessage {
  return {
    id: row.id,
    saved: row.saved,
    acknowledged: row.acknowledged,
    replyTo: row.replyTo,
    submissionId: row.submissionId,
    senderType: row.senderType === "client" ? "client" : "studio",
    author: row.author,
    subject: row.subject,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    readAt: row.readAt ? row.readAt.toISOString() : null,
    delivery: row.delivery,
  };
}

/** One request's conversation, oldest first. Scoped by client_id. */
export async function listConversation(
  clientId: string,
  submissionId: string
): Promise<ConversationMessage[]> {
  const rows = await getDb()
    .select(columns)
    .from(clientReplies)
    .where(
      and(
        eq(clientReplies.clientId, clientId), permittedThread(clientId,clientReplies.submissionId),
        eq(clientReplies.submissionId, submissionId)
      )
    )
    .orderBy(asc(clientReplies.createdAt), asc(clientReplies.id));
  return rows.map(toMessage);
}

/** Messages for a set of the client's submissions, oldest first. */
export async function listConversationsFor(
  clientId: string,
  submissionIds: string[]
): Promise<ConversationMessage[]> {
  if (!submissionIds.length) return [];
  const rows = await getDb()
    .select(columns)
    .from(clientReplies)
    .where(
      and(
        eq(clientReplies.clientId, clientId), permittedThread(clientId,clientReplies.submissionId),
        inArray(clientReplies.submissionId, submissionIds)
      )
    )
    .orderBy(asc(clientReplies.createdAt), asc(clientReplies.id));
  return rows.map(toMessage);
}

/**
 * Append a client message idempotently and reopen the conversation.
 *
 * The primary key is the idempotency key: a retry of the same draft reuses it,
 * so a lost response cannot store a second message. A new client message always
 * reopens a resolved conversation.
 */
export async function appendClientMessage(input: {
  id: string;
  submissionId: string;
  clientId: string;
  author: string;
  body: string;
  replyTo?: string | null;
}): Promise<{
  state: "created" | "existing";
  message: ConversationMessage;
} | null> {
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${input.id}))`);
    const [owner]=await tx.select({id:submissions.id}).from(submissions).where(and(eq(submissions.id,input.submissionId),eq(submissions.clientId,input.clientId),permittedThread(input.clientId,submissions.id)));
    if(!owner) throw new Error("Request unavailable");
    const [draft]=await tx.select({body:messageDrafts.body,reply:messageDrafts.replyTo}).from(messageDrafts).where(and(eq(messageDrafts.id,input.id),eq(messageDrafts.clientId,input.clientId),eq(messageDrafts.submissionId,input.submissionId)));
    if(draft && (draft.body.trim()!==input.body.trim()||draft.reply!==(input.replyTo??null)))return null;
    if (input.replyTo) {
      const [parent] = await tx
        .select({ id: clientReplies.id })
        .from(clientReplies)
        .where(
          and(
            eq(clientReplies.id, input.replyTo),
            eq(clientReplies.clientId, input.clientId),
            eq(clientReplies.submissionId, input.submissionId)
          )
        );
      if (!parent) return null;
    }
    const [created] = await tx
      .insert(clientReplies)
      .values({
        id: input.id,
        replyTo: input.replyTo ?? null,
        submissionId: input.submissionId,
        clientId: input.clientId,
        author: input.author,
        subject: null,
        body: input.body,
        channel: "portal",
        delivery: "pending",
        senderType: "client",
      })
      .onConflictDoNothing({ target: clientReplies.id })
      .returning(columns);

    if (!created) {
      const [existing] = await tx
        .select(columns)
        .from(clientReplies)
        .where(
          and(
            eq(clientReplies.id, input.id),
            eq(clientReplies.clientId, input.clientId),
            eq(clientReplies.submissionId, input.submissionId),
            eq(clientReplies.senderType, "client")
          )
        )
        .limit(1);
      return existing &&
        existing.body === input.body &&
        existing.replyTo === (input.replyTo ?? null)
        ? { state: "existing" as const, message: toMessage(existing) }
        : null;
    }

    await tx
      .delete(messageDrafts)
      .where(
        and(
          eq(messageDrafts.clientId, input.clientId),
          eq(messageDrafts.submissionId, input.submissionId),
          eq(messageDrafts.id, input.id)
        )
      );
    return { state: "created" as const, message: toMessage(created) };
  });
}

/** Mark the studio's messages in one conversation read by the client. */
export async function markConversationReadByClient(
  clientId: string,
  submissionId: string,
  ids: string[]
): Promise<void> {
  if (!ids.length) return;
  await getDb()
    .update(clientReplies)
    .set({ readAt: sql`now()` })
    .where(
      and(
        eq(clientReplies.clientId, clientId), permittedThread(clientId,clientReplies.submissionId),
        eq(clientReplies.submissionId, submissionId),
        eq(clientReplies.senderType, "studio"),
        isNull(clientReplies.readAt),
        inArray(clientReplies.id, ids)
      )
    );
}

/** Unread studio messages per submission, for a client. */
export async function clientUnreadBySubmission(
  clientId: string
): Promise<Map<string, number>> {
  const rows = await getDb()
    .select({
      submissionId: clientReplies.submissionId,
      unread: sql<number>`count(*)::int`,
    })
    .from(clientReplies)
    .where(
      and(
        eq(clientReplies.clientId, clientId), permittedThread(clientId,clientReplies.submissionId),
        eq(clientReplies.senderType, "studio"),
        isNull(clientReplies.readAt)
      )
    )
    .groupBy(clientReplies.submissionId);
  return new Map(rows.map((row) => [row.submissionId, row.unread]));
}

/** The client's total unread studio messages. */
export async function clientUnreadTotal(clientId: string): Promise<number> {
  const [row] = await getDb()
    .select({ unread: sql<number>`count(*)::int` })
    .from(clientReplies)
    .where(
      and(
        eq(clientReplies.clientId, clientId), permittedThread(clientId,clientReplies.submissionId),
        eq(clientReplies.senderType, "studio"),
        isNull(clientReplies.readAt)
      )
    );
  return row?.unread ?? 0;
}

/** Record the staff-notification outcome for a stored client message. */
export async function setMessageDelivery(
  id: string,
  delivery: "sent" | "failed"
): Promise<void> {
  await getDb()
    .update(clientReplies)
    .set({ delivery, sentAt: delivery === "sent" ? sql`now()` : null })
    .where(eq(clientReplies.id, id));
}

/** The client's view of the conversation state. Defaults to open. */
export async function clientConversationStatus(
  clientId: string,
  submissionId: string
): Promise<"open" | "resolved"> {
  const [row] = await getDb()
    .select({ status: clientConversations.status })
    .from(clientConversations)
    .where(
      and(
        eq(clientConversations.clientId, clientId),
        eq(clientConversations.submissionId, submissionId)
      )
    )
    .limit(1);
  return row?.status === "resolved" ? "resolved" : "open";
}
