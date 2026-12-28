import { ReadReceipts } from "@/components/workspace/ReadReceipts";
import Link from "next/link";
import { notFound } from "next/navigation";

import { formatLongDay } from "@/lib/workspace/format";
import { readRequest, readRequests, withReplyTimes } from "@/lib/workspace/projection";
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
import Access from "../../Access";
import styles from "../../workspace.module.css";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function RequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  if (!UUID.test(id)) notFound();

  // Scoping by client_id means another client's request is simply not found.
  const row = await readRequest(client.id, id);
  if (!row) notFound();

  const [request, messages] = await Promise.all([
    readRequests(client.id, [row]),
    listConversation(client.id, row.id),
  ]);
  const [view] = withReplyTimes(request, messages);

  // Snapshot what was unread before this view marks the thread read, so the
  // "New" markers survive the read.
  const unreadIds = new Set(
    messages
      .filter((message) => message.senderType === "studio" && !message.readAt)
      .map((message) => message.id),
  );
  const status = await clientConversationStatus(client.id, row.id);

  return (
    <>
      <Link className={styles.breadcrumb} href="/workspace/requests">
        <Icon name="back" />
        Requests
      </Link>

      <div className={styles.detailHead}>
        <div>
          <p className={styles.eyebrow}>{view.reference}</p>
          <h1 className={styles.detailTitle}>{view.title}</h1>
        </div>
      </div>

      <div className={styles.props}>
        <div>
          <p className={styles.propLabel}>Status</p>
          <p className={styles.propValue}>
            <StatusPill status={view.status} label={view.line.label} />
          </p>
        </div>
        <div>
          <p className={styles.propLabel}>Engineer</p>
          <p className={styles.propValue}>{view.representativeName ?? "Unassigned"}</p>
        </div>
        <div>
          <p className={styles.propLabel}>Started</p>
          <p className={styles.propValue}>{formatLongDay(view.createdAt)}</p>
        </div>
        <div>
          <p className={styles.propLabel}>Updated</p>
          <p className={styles.propValue}>{formatLongDay(view.updatedAt)}</p>
        </div>
      </div>

      <div className={styles.detailGrid}>
        <div className={styles.detailMain}>
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2 className={styles.panelTitle}>Conversation</h2>
              <span className={styles.panelNote}>
                {messages.length} {messages.length === 1 ? "message" : "messages"}
              </span>
            </div>
            <div className={styles.panelBody}>
              <ReadReceipts audience="client" submissionId={row.id} unreadKey={[...unreadIds].join(",")}>
                <ConversationThread messages={messages} unreadIds={unreadIds} />
              </ReadReceipts>
              {status === "resolved" ? (
                <p className={styles.emptyLetters} role="status">
                  This conversation was marked resolved. Send a message and it reopens.
                </p>
              ) : null}
              <Composer submissionId={row.id} />
            </div>
          </section>
          <SyncNote sync={view.sync} />
        </div>

        <aside className={styles.detailAside}>
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2 className={styles.panelTitle}>Your engineer</h2>
            </div>
            <div className={styles.panelBody}>
              {view.representativeName ? (
                <EngineerSpotlight slug={view.representativeSlug} />
              ) : (
                <p className={styles.statusCardEmpty}>To be assigned.</p>
              )}
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2 className={styles.panelTitle}>What happens next</h2>
            </div>
            <div className={styles.panelBody}>
              <p style={{ margin: 0, fontSize: 13.5, fontWeight: 550 }}>{view.line.next}</p>
              <p className={styles.statusCardMeta}>{view.line.response}</p>
            </div>
          </section>

          <a className={styles.buttonQuiet} href="mailto:contact@bpulse.dev">
            <Icon name="mail" />
            Contact the studio
          </a>
        </aside>
      </div>
    </>
  );
}
