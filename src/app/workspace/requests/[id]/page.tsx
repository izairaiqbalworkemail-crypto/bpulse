import {listClientProjects} from "@/lib/platform/queries";
import { ReadReceipts } from "@/components/workspace/ReadReceipts";
import { threadDrafts } from "@/lib/workspace/mailbox";
import { messagePreview } from "@/lib/workspace/message-preview";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatLongDay } from "@/lib/workspace/format";
import {
  readRequest,
  readRequests,
  withReplyTimes,
} from "@/lib/workspace/projection";
import {
  clientConversationStatus,
  listConversation,
} from "@/lib/workspace/conversation";
import { currentClient } from "@/lib/workspace/security";
import { Composer } from "@/components/workspace/Composer";
import { ConversationThread } from "@/components/workspace/ConversationThread";
import { EngineerSpotlight } from "@/components/workspace/EngineerSpotlight";
import { Icon } from "@/components/workspace/Icon";
import { StatusPill } from "@/components/workspace/StatusPill";
import { SyncNote } from "@/components/workspace/SyncNote";
import { RequestsList } from "@/components/workspace/RequestsList";
import { ThreadViewport } from "@/components/workspace/ThreadViewport";
import s from "@/components/workspace/Mailbox.module.css";
import Access from "../../Access";
import styles from "../../workspace.module.css";
import { requestItems } from "../items";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function RequestDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const row = await readRequest(client.id, id);
  if (!row) notFound();
  const [request, messages, status, items, drafts,projects] = await Promise.all([
    readRequests(client.id, [row]),
    listConversation(client.id, id),
    clientConversationStatus(client.id, id),
    requestItems(client.id),
    threadDrafts(client.id, id),listClientProjects(client.id),
  ]);
  const [view] = withReplyTimes(request, messages);
  const unreadIds = new Set(
    messages
      .filter((m) => m.senderType === "studio" && !m.readAt)
      .map((m) => m.id)
  );
  return (
    <>
      <Link className={styles.breadcrumb} href="/workspace/requests">
        <Icon name="back" />
        Requests
      </Link>
      <header className={s.heading}>
        <div>
          <span>{view.reference} · Private to you and studio staff</span>
          {projects.filter(p=>p.requestIds.includes(id)).map(p=><Link key={p.id} href={"/workspace/projects/"+p.id}>{p.name} →</Link>)}
          <h1 className={styles.detailTitle}>{view.title}</h1>
        </div>
        <StatusPill status={view.status} label={view.line.label} />
      </header>
      <div className={s.panes}>
        <aside className={s.sidePane}>
          {items.length > 1 && <RequestsList current={id} items={items} />}
          <section className={s.info}>
            <h2>Next step</h2>
            <p>{view.line.next}</p>
            <p>{view.line.response}</p>
            {view.representativeName && (
              <EngineerSpotlight slug={view.representativeSlug} />
            )}
            <dl>
              {!view.representativeName && (
                <>
                  <dt>Engineer</dt>
                  <dd>Pending assignment</dd>
                </>
              )}
              <dt>Started</dt>
              <dd>{formatLongDay(view.createdAt)}</dd>
              <dt>Updated</dt>
              <dd>{formatLongDay(view.updatedAt)}</dd>
            </dl>
            <a href="mailto:contact@bpulse.dev">
              <Icon name="mail" />
              Contact the studio
            </a>
          </section>
          <SyncNote sync={view.sync} />
        </aside>
        <section className={s.panel}>
          <div className={s.panelTop}>
            <h2>Conversation</h2>
            <span>
              {messages.length} {messages.length === 1 ? "message" : "messages"}
            </span>
          </div>
          <ThreadViewport lastId={messages.at(-1)?.id}>
            <ReadReceipts
              audience="client"
              submissionId={id}
              unreadKey={[...unreadIds].join(",")}
            >
              <ConversationThread
                messages={messages}
                unreadIds={unreadIds}
                clientName={client.displayName}
              />
            </ReadReceipts>
          </ThreadViewport>
          {status === "resolved" && (
            <p className={s.notice} role="status">
              Resolved. Sending a message will reopen this conversation.
            </p>
          )}
          <Composer
            key={id}
            submissionId={id}
            initial={drafts[0]} drafts={drafts}
            previews={Object.fromEntries(
              messages.map((m) => [m.id, messagePreview(m.body)])
            )}
          />
        </section>
      </div>
    </>
  );
}
