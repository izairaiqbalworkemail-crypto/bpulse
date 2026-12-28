import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { ConversationControls } from "@/components/admin/ConversationControls";
import { ReplyComposer, type PublishedReply } from "@/components/admin/ReplyComposer";
import { getStaffConversation, markStaffRead } from "@/lib/admin/conversation";
import { formatDay, formatTime } from "@/lib/workspace/format";

import styles from "@/app/admin/admin.module.css";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ConversationDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const data = await getStaffConversation(id);
  if (!data) notFound();
  const { conversation, messages } = data;

  // Reading the desk conversation marks the client's messages read. The unread
  // count in the header was captured before this write.
  await markStaffRead(id);

  const studioReplies: PublishedReply[] = messages
    .filter((message) => message.senderType === "studio")
    .map((message) => ({
      id: message.id,
      createdAt: message.createdAt,
      subject: message.subject,
      body: message.body,
      delivery: message.delivery,
      sentAt: null,
    }));

  return (
    <>
      <AdminPageHead
        eyebrow={`${conversation.reference} · ${conversation.requestType}`}
        title={conversation.clientName ?? conversation.clientEmail}
        lede={`${conversation.clientEmail} · ${
          conversation.status === "resolved" ? "Resolved" : "Open"
        }${conversation.unread ? ` · ${conversation.unread} unread` : ""}`}
        actions={
          <ConversationControls submissionId={conversation.submissionId} status={conversation.status} />
        }
      />

      <div className={styles.split}>
        <div>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Conversation</h2>
            <span className={styles.sectionNote}>
              {messages.length} {messages.length === 1 ? "message" : "messages"}
            </span>
          </div>

          {messages.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>No messages yet</p>
              <p className={styles.emptyBody}>The first reply will appear here and in the client workspace.</p>
            </div>
          ) : (
            <ol className="space-y-5">
              {messages.map((message) => (
                <li
                  key={message.id}
                  className={`border-l-2 pl-4 ${
                    message.senderType === "client" ? "border-ink/30" : "border-gold/60"
                  }`}
                >
                  <p className="font-plex-mono text-[10.5px] uppercase tracking-[0.08em] text-quill/60">
                    {message.senderType === "client" ? "Client" : `Studio · ${message.author}`}
                    {" · "}
                    {formatDay(message.createdAt)} {formatTime(message.createdAt)}
                  </p>
                  {message.subject ? (
                    <p className="mt-1 font-newsreader text-[15px] font-semibold text-ink">
                      {message.subject}
                    </p>
                  ) : null}
                  <p className="mt-1 whitespace-pre-line font-newsreader text-[15px] leading-relaxed text-ink/85">
                    {message.body}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>

        <aside className={styles.detail}>
          <div className={styles.detailHead}>
            <h2 className={styles.detailTitle}>Reply to the client</h2>
          </div>
          <div className={styles.detailBody}>
            <p className={styles.detailValue}>
              Publishing stores the reply in the workspace before emailing it.
            </p>
            <ReplyComposer
              to={conversation.clientEmail}
              subject={`bpulse · ${conversation.reference}`}
              submissionId={conversation.submissionId}
              replies={studioReplies}
            />
          </div>

          <div className={styles.detailHead} style={{ marginTop: 14 }}>
            <h2 className={styles.detailTitle}>Client record</h2>
          </div>
          <div className={styles.detailBody}>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Email</span>
              <span className={styles.detailValue}>{conversation.clientEmail}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Request</span>
              <span className={styles.detailValue}>
                {conversation.reference} · {conversation.requestType}
              </span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>State</span>
              <span className={styles.detailValue}>
                {conversation.status === "resolved" ? "Resolved" : "Open"}
                {conversation.unread ? ` · ${conversation.unread} unread` : ""}
              </span>
            </div>
            <p>
              <Link className={styles.link} href="/admin/inbox">
                Open the intake inbox
              </Link>
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
