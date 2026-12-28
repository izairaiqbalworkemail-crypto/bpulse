import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { clientReplies, type ClientReply } from "@/lib/db/schema";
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
 * Persist a published reply before any email is attempted.
 *
 * The primary key doubles as the idempotency key: a double click reuses the
 * same id, so the second insert is a no-op and the caller can see that the
 * reply already exists instead of publishing it twice.
 */
export async function publishReply(input: PublishReplyInput): Promise<PublishOutcome | null> {
  if (!env.DATABASE_URL) return null;

  const values = {
    ...(input.id ? { id: input.id } : {}),
    submissionId: input.submissionId,
    clientId: input.clientId,
    author: input.author,
    subject: input.subject,
    body: input.body,
    channel: "email",
    delivery: "pending",
  };

  const [created] = await getDb()
    .insert(clientReplies)
    .values(values)
    .onConflictDoNothing({ target: clientReplies.id })
    .returning();

  if (created) return { state: "created", reply: created };

  const [existing] = await getDb()
    .select()
    .from(clientReplies)
    .where(eq(clientReplies.id, input.id ?? ""))
    .limit(1);
  return existing ? { state: "existing", reply: existing } : null;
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
