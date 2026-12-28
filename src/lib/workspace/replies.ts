import { asc, eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { clientReplies } from "@/lib/db/schema";

export type ClientReplyView = {
  id: string;
  submissionId: string;
  createdAt: string;
  subject: string;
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
    .where(eq(clientReplies.clientId, clientId))
    .orderBy(asc(clientReplies.createdAt), asc(clientReplies.id));

  return rows.map((row) => ({
    id: row.id,
    submissionId: row.submissionId,
    createdAt: row.createdAt.toISOString(),
    subject: row.subject,
    body: row.body,
  }));
}
