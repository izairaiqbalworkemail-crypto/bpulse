import { and, asc, eq, inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { clientReplies } from "@/lib/db/schema";

export type ClientReplyView = {
  id: string;
  submissionId: string;
  createdAt: string;
  subject: string | null;
  body: string;
};

/**
 * Published replies for one client. Every row in client_replies is published by
 * definition — it is written before the email is attempted — so no delivery
 * filter is needed here. Scoped by client_id, never by a caller-supplied id.
 */
export async function listClientReplies(clientId: string): Promise<ClientReplyView[]> {
  const rows = await getDb()
    .select({
      id: clientReplies.id,
      submissionId: clientReplies.submissionId,
      createdAt: clientReplies.createdAt,
      subject: clientReplies.subject,
      body: clientReplies.body,
    })
    .from(clientReplies)
    .where(and(eq(clientReplies.clientId, clientId), eq(clientReplies.senderType, "studio")))
    .orderBy(asc(clientReplies.createdAt), asc(clientReplies.id));

  return rows.map((row) => ({
    id: row.id,
    submissionId: row.submissionId,
    createdAt: row.createdAt.toISOString(),
    subject: row.subject,
    body: row.body,
  }));
}

/** Replies for a specific set of the client's own submissions, oldest first. */
export async function listRepliesFor(
  clientId: string,
  submissionIds: string[],
): Promise<ClientReplyView[]> {
  if (!submissionIds.length) return [];
  const rows = await getDb()
    .select({
      id: clientReplies.id,
      submissionId: clientReplies.submissionId,
      createdAt: clientReplies.createdAt,
      subject: clientReplies.subject,
      body: clientReplies.body,
    })
    .from(clientReplies)
    .where(
      and(
        eq(clientReplies.clientId, clientId),
        inArray(clientReplies.submissionId, submissionIds),
        eq(clientReplies.senderType, "studio"),
      ),
    )
    .orderBy(asc(clientReplies.createdAt), asc(clientReplies.id));

  return rows.map((row) => ({
    id: row.id,
    submissionId: row.submissionId,
    createdAt: row.createdAt.toISOString(),
    subject: row.subject,
    body: row.body,
  }));
}
