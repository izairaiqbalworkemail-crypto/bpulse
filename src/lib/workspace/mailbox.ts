import { permittedThread } from "@/lib/workspace/thread-access";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  clientReplies as messages,
  messageDrafts as drafts,
  submissions,
} from "@/lib/db/schema";
import { messagePreview } from "./message-preview";
import { reference } from "./projection";

export async function messageMatches(
  clientId: string,
  term: string,
  savedOnly: boolean,
  before?: string
) {
  const rows = await getDb()
    .select({
      id: messages.id,
      thread: messages.submissionId,
      body: messages.body,
      date: messages.createdAt,
      saved: messages.saved,
      sender: messages.senderType,
    })
    .from(messages)
    .where(
      and(
        eq(messages.clientId, clientId),
        permittedThread(clientId, messages.submissionId),
        before
          ? sql`(${messages.createdAt},${messages.id}) < (select cursor_message.created_at,cursor_message.id from conversation_messages cursor_message where cursor_message.id=${before} and cursor_message.client_id=${clientId} and ${permittedThread(clientId, sql`cursor_message.submission_id`)})`
          : undefined,
        savedOnly ? eq(messages.saved, true) : undefined,
        term
          ? sql`strpos(lower(${messages.body}), lower(${term})) > 0`
          : undefined
      )
    )
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(50);
  return rows.map((row) => ({
    ...row,
    date: row.date.toISOString(),
    body: messagePreview(row.body),
    reference: reference(row.thread),
  }));
}

export async function changeMark(
  clientId: string,
  id: string,
  kind: "saved" | "acknowledged",
  value: boolean
) {
  const [row] = await getDb()
    .update(messages)
    .set(kind === "saved" ? { saved: value } : { acknowledged: value })
    .where(
      and(
        eq(messages.id, id),
        eq(messages.clientId, clientId),
        permittedThread(clientId, messages.submissionId),
        kind === "acknowledged" ? eq(messages.senderType, "studio") : undefined
      )
    )
    .returning({ id: messages.id });
  return !!row;
}

export async function threadDrafts(clientId: string, thread: string) {
  return getDb()
    .select({ text: drafts.body, id: drafts.id, replyTo: drafts.replyTo })
    .from(drafts)
    .where(
      and(
        eq(drafts.clientId, clientId),
        permittedThread(clientId, drafts.submissionId),
        eq(drafts.submissionId, thread),
        gt(drafts.updatedAt, sql`now()-interval '7 days'`)
      )
    )
    .orderBy(desc(drafts.updatedAt))
    .limit(5);
}

export type ClientDraft = { id: string; text: string; replyTo: string | null };
export async function writeDraft(
  clientId: string,
  thread: string,
  draft: ClientDraft,
  previous?: ClientDraft | null
) {
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${draft.id}))`);
    const owned = and(
      eq(drafts.clientId, clientId),
      permittedThread(clientId, drafts.submissionId),
      eq(drafts.submissionId, thread),
      eq(drafts.id, draft.id)
    );
    const [existing] = await tx
      .select({ text: drafts.body, replyTo: drafts.replyTo })
      .from(drafts)
      .where(owned);
    if (
      existing &&
      existing.text === draft.text &&
      existing.replyTo === draft.replyTo
    )
      return true;
    if (
      existing
        ? !previous ||
          existing.text !== previous.text ||
          existing.replyTo !== previous.replyTo
        : previous
    )
      return "conflict" as const;
    if (!draft.text) {
      await tx.delete(drafts).where(owned);
      return true;
    }
    const [owner] = await tx
      .select({ id: submissions.id })
      .from(submissions)
      .where(
        and(
          eq(submissions.id, thread),
          eq(submissions.clientId, clientId),
          permittedThread(clientId, submissions.id)
        )
      );
    if (!owner) return false;
    if (draft.replyTo) {
      const [target] = await tx
        .select({ id: messages.id })
        .from(messages)
        .where(
          and(
            eq(messages.clientId, clientId),
            permittedThread(clientId, messages.submissionId),
            eq(messages.submissionId, thread),
            eq(messages.id, draft.replyTo)
          )
        );
      if (!target) return false;
    }
    const [sent] = await tx
      .select({ id: messages.id })
      .from(messages)
      .where(eq(messages.id, draft.id));
    if (sent) return false;
    const values = {
      body: draft.text,
      replyTo: draft.replyTo,
      updatedAt: new Date(),
    };
    const [row] = await tx
      .insert(drafts)
      .values({ ...values, clientId, submissionId: thread, id: draft.id })
      .onConflictDoUpdate({ target: drafts.id, set: values, setWhere: owned })
      .returning({ id: drafts.id });
    return !!row;
  });
}
