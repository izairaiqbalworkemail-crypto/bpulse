import { ReadReceipts } from "@/components/workspace/ReadReceipts";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { ConversationControls } from "@/components/admin/ConversationControls";
import { ReplyComposer } from "@/components/admin/ReplyComposer";
import { RequestsList } from "@/components/workspace/RequestsList";
import { ThreadViewport } from "@/components/workspace/ThreadViewport";
import { ConversationThread } from "@/components/workspace/ConversationThread";
import {
  getStaffConversation,
  listStaffConversations,
} from "@/lib/admin/conversation";
import { staffItems } from "../items";
import s from "@/components/workspace/Mailbox.module.css";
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
  const [data, all] = await Promise.all([
    getStaffConversation(id),
    listStaffConversations(),
  ]);
  if (!data) notFound();
  const { conversation, messages } = data;
  const unreadIds = new Set(
    messages
      .filter((m) => m.senderType === "client" && !m.readAt)
      .map((m) => m.id)
  );
  const studioReplies = messages
    .filter((m) => m.senderType === "studio")
    .map((m) => ({
      id: m.id,
      createdAt: m.createdAt,
      subject: m.subject,
      delivery: m.delivery,
    }));
  return (
    <>
      <Link className={styles.link} href="/admin/conversations?filter=all">
        All conversations
      </Link>
      <AdminPageHead
        eyebrow={conversation.reference + " · " + conversation.requestType}
        title={conversation.clientName || conversation.clientEmail}
        lede={[
          conversation.clientName && conversation.clientEmail,
          conversation.status === "resolved" ? "Resolved" : "Open",
          conversation.unread && conversation.unread + " unread",
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <ConversationControls
            submissionId={id}
            status={conversation.status}
          />
        }
      />
      <div className={s.panes}>
        <aside className={s.sidePane}>
          <RequestsList items={staffItems(all)} current={id} staff />
        </aside>
        <section className={s.panel}>
          <div className={s.panelTop}>
            <h2>
              {messages.length} {messages.length === 1 ? "message" : "messages"}
            </h2>
            <Link className={styles.link} href={"/admin/inbox?id=" + id}>
              Open intake record
            </Link>
          </div>
          <ThreadViewport lastId={messages.at(-1)?.id}>
            <ReadReceipts
              audience="staff"
              submissionId={id}
              unreadKey={[...unreadIds].join(",")}
            >
              <ConversationThread
                messages={messages}
                staff
                unreadIds={unreadIds}
                clientName={conversation.clientName}
              />
            </ReadReceipts>
          </ThreadViewport>
          <div className={s.staffReply}>
            <ReplyComposer
              key={id}
              to={conversation.clientEmail}
              subject={"bpulse · " + conversation.reference}
              submissionId={id}
              replies={studioReplies}
            />
            <small>
              Published replies appear in the workspace. Email status is tracked
              separately.
            </small>
          </div>
        </section>
      </div>
    </>
  );
}
