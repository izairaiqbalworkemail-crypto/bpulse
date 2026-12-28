import { and, eq, isNull, sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { clientConversations, clientReplies, type ClientReply } from "@/lib/db/schema";
import { env } from "@/lib/env";

export type PublishReplyInput = {
  /** Caller-generated idempotency key. A retry of the same key never republishes. */
  id?: string;
  submissionId: string;
  clientId: string;
  author: string;
  subject: string;
  body: string;
};

export type PublishOutcome =
  | { state: "created"; reply: ClientReply }
  | { state: "existing"; reply: ClientReply };

/**
 * Persist a published studio reply before any email is attempted.
 *
 * The primary key doubles as the idempotency key: a double click reuses the
 * same id, so the second insert is a no-op and the caller can see that the
 * reply already exists instead of publishing it twice.
 *
 * The reply is also a conversation message: this creates or reopens the
 * request's conversation and marks the client's messages read, because a staff
 * reply means the studio has seen them.
 */
export async function publishReply(input: PublishReplyInput): Promise<PublishOutcome | null> {
  if (!env.DATABASE_URL) return null;

  return getDb().transaction(async (tx) => {
    const [created] = await tx
      .insert(clientReplies)
      .values({
        ...(input.id ? { id: input.id } : {}),
        submissionId: input.submissionId,
        clientId: input.clientId,
        author: input.author,
        subject: input.subject,
        body: input.body,
        channel: "email",
        delivery: "pending",
        senderType: "studio",
      })
      .onConflictDoNothing({ target: clientReplies.id })
      .returning();

    if (!created) {
      const [existing] = await tx
        .select()
        .from(clientReplies)
        .where(eq(clientReplies.id, input.id ?? ""))
        .limit(1);
      return existing ? { state: "existing" as const, reply: existing } : null;
    }

    await tx
      .insert(clientConversations)
      .values({
        submissionId: input.submissionId,
        clientId: input.clientId,
        status: "open",
        lastMessageAt: sql`now()`,
      })
      .onConflictDoUpdate({
        target: clientConversations.submissionId,
        set: { status: "open", lastMessageAt: sql`now()`, updatedAt: sql`now()` },
      });

    await tx
      .update(clientReplies)
      .set({ readAt: sql`now()` })
      .where(
        and(
          eq(clientReplies.submissionId, input.submissionId),
          eq(clientReplies.senderType, "client"),
          isNull(clientReplies.readAt),
        ),
      );

    return { state: "created" as const, reply: created };
  });
}

export async function getReplyById(id: string): Promise<ClientReply | null> {
  if (!env.DATABASE_URL) return null;
  const [row] = await getDb().select().from(clientReplies).where(eq(clientReplies.id, id)).limit(1);
  return row ?? null;
}

export async function setReplyDelivery(
  id: string,
  delivery: "sent" | "failed",
): Promise<boolean> {
  if (!env.DATABASE_URL) return false;
  const updated = await getDb()
    .update(clientReplies)
    .set({ delivery, sentAt: delivery === "sent" ? new Date() : null })
    .where(eq(clientReplies.id, id))
    .returning({ id: clientReplies.id });
  return updated.length > 0;
}
