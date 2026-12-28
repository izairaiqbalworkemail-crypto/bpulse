import Link from "next/link";

import { currentClient } from "@/lib/workspace/security";
import {
  buildActivity,
  listSubmissionRows,
  readRequests,
  specialistFor,
  withReplyTimes,
  withUnread,
} from "@/lib/workspace/projection";
import { listRepliesFor } from "@/lib/workspace/replies";
import { clientUnreadBySubmission } from "@/lib/workspace/conversation";
import { firstName } from "@/lib/workspace/format";
import { ActivityFeed } from "@/components/workspace/ActivityFeed";
import { Engineer } from "@/components/workspace/Engineer";
import { Icon } from "@/components/workspace/Icon";
import { RequestsList } from "@/components/workspace/RequestsList";
import { StatusPill } from "@/components/workspace/StatusPill";
import Access from "./Access";
import styles from "./workspace.module.css";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;

function isOpen(status: string) {
  return !["closed", "completed", "archived"].includes(status);
}

export default async function Overview() {
  const client = await currentClient();
  if (!client) return <Access />;

  const rows = await listSubmissionRows(client.id, PAGE_SIZE, 0);
  const [replies, unread] = await Promise.all([
    listRepliesFor(client.id, rows.map((row) => row.id)),
    clientUnreadBySubmission(client.id),
  ]);
  const views = withUnread(withReplyTimes(await readRequests(client.id, rows), replies), unread);

  const open = views.filter((view) => isOpen(view.status));
  const active = open[0];
  const activity = buildActivity(views, replies);
  const name = firstName(client.displayName);
  const unreadTotal = [...unread.values()].reduce((sum, count) => sum + count, 0);

  const engineers = [
    ...new Set(open.map((view) => view.representativeSlug).filter((slug): slug is string => Boolean(slug))),
  ]
    .map((slug) => specialistFor(slug))
    .filter((person): person is NonNullable<ReturnType<typeof specialistFor>> => Boolean(person));

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <p className={styles.eyebrow}>Overview</p>
          <h1 className={styles.pageTitle}>{name ? `Welcome back, ${name}` : "Your workspace"}</h1>
          <p className={styles.pageSub}>
            {open.length
              ? `${open.length} open request${open.length === 1 ? "" : "s"} · ${views.length} total`
              : views.length
                ? `${views.length} request${views.length === 1 ? "" : "s"}, all closed`
                : "No requests yet"}
            {unreadTotal ? ` · ${unreadTotal} unread` : ""}
          </p>
        </div>
      </div>

      {active ? (
        <section className={styles.statusCard} aria-label="Current work">
          <div className={styles.statusCardMain}>
            <StatusPill status={active.status} label={active.line.label} />
            <p className={styles.statusCardTitle}>{active.title}</p>
            <p className={styles.statusCardMeta}>
              {active.reference} · {active.line.next}
              {active.unread ? ` · ${active.unread} unread` : ""}
            </p>
          </div>
          <div className={styles.statusCardSide}>
            <Engineer
              slug={active.representativeSlug}
              name={active.representativeName}
              profile={active.representativeProfile}
            />
            <Link className={styles.button} href={"/workspace/requests/" + active.id}>
              Open request
              <Icon name="arrow" />
            </Link>
          </div>
        </section>
      ) : (
        <section className={styles.statusCard} aria-label="Current work">
          <p className={styles.statusCardEmpty}>
            Nothing is in progress. Start a request and it will appear here.
          </p>
          <a className={styles.button} href="/contact">
            <Icon name="plus" />
            New request
          </a>
        </section>
      )}

      <div className={styles.gridMain} style={{ marginTop: 18 }}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 className={styles.panelTitle}>Your requests</h2>
            {views.length > 6 ? (
              <Link className={styles.panelLink} href="/workspace/requests">
                View all
              </Link>
            ) : null}
          </div>
          <RequestsList
            requests={views.slice(0, 6)}
            empty={
              <div className={styles.panelBody}>
                <p className={styles.statusCardEmpty} style={{ marginBottom: 14 }}>
                  You have not sent a request yet.
                </p>
                <a className={styles.buttonQuiet} href="/contact">
                  Start a request
                </a>
              </div>
            }
          />
        </section>

        <div className={styles.stack}>
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2 className={styles.panelTitle}>Recent activity</h2>
            </div>
            <ActivityFeed events={activity} />
          </section>

          {engineers.length ? (
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <h2 className={styles.panelTitle}>Your engineers</h2>
              </div>
              <div className={styles.panelBody} style={{ display: "grid", gap: 14 }}>
                {engineers.map((person) => (
                  <Engineer
                    key={person.id}
                    slug={person.id}
                    name={person.name}
                    profile={"/team/" + person.id}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
