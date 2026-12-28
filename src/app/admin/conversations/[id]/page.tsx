import { ReadReceipts } from "@/components/workspace/ReadReceipts";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { ConversationControls } from "@/components/admin/ConversationControls";
import { ReplyComposer, type PublishedReply } from "@/components/admin/ReplyComposer";
import { getStaffConversation } from "@/lib/admin/conversation";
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
            <ReadReceipts audience="staff" submissionId={id} unreadKey={messages.filter(m => m.senderType === "client" && !m.readAt).map(m => m.id).join(",")}>
            <ol className={styles.timeline}>
              {messages.map((message) => (
                <li
                  key={message.id}
                  data-unread={message.senderType === "client" && !message.readAt ? message.id : undefined}
                  className={styles.timelineMessage}
                >
                  <p className={styles.timelineMeta}>
                    {message.senderType === "client" ? "Client" : `Studio · ${message.author}`}
                    {" · "}
                    {formatDay(message.createdAt)} {formatTime(message.createdAt)}
                  </p>
                  {message.subject ? (
                    <p className={styles.cellStrong}>
                      {message.subject}
                    </p>
                  ) : null}
                  <p className={styles.timelineText}>
                    {message.body}
                  </p>
                </li>
              ))}
            </ol>
            </ReadReceipts>
          )}
        </div>

        <aside className={styles.detail}>
          <div className={styles.detailHead}>
            <h2 className={styles.detailTitle}>Reply to the client</h2>
          </div>
          <div className={styles.detailBody}>
            <p className={styles.detailValue}>
              Replies appear in the client workspace. Email status is shown separately.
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
              <Link className={styles.link} href={`/admin/inbox?id=${id}`}>
                Open the intake inbox
              </Link>
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
