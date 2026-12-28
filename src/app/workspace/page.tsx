import Link from "next/link";

import { currentClient } from "@/lib/workspace/security";
import { firstName } from "@/lib/workspace/format";
import { formatDay, formatLongDay } from "@/lib/workspace/format";
import { clientUnreadBySubmission } from "@/lib/workspace/conversation";
import { listRepliesFor } from "@/lib/workspace/replies";
import {
  listSubmissionRows,
  readRequests,
  withReplyTimes,
  withUnread,
} from "@/lib/workspace/projection";
import { activitySince, getClientLastSeen, listClientProjects } from "@/lib/platform/queries";
import { ActionStrip, Masthead, SectionRule, StageRail } from "@/components/workspace/Workroom";
import { VisitMarker } from "@/components/workspace/VisitMarker";
import Access from "./Access";
import styles from "./workspace.module.css";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;

const STAGE_LABEL: Record<string, string> = {
  scoping: "Scoping",
  active: "In progress",
  paused: "Paused",
  completed: "Completed",
  archived: "Closed",
};

export default async function Overview() {
  const client = await currentClient();
  if (!client) return <Access />;

  const [lastSeen, projects] = await Promise.all([
    getClientLastSeen(client.id),
    listClientProjects(client.id),
  ]);

  const rows = await listSubmissionRows(client.id, PAGE_SIZE, 0);
  const [replies, unread] = await Promise.all([
    listRepliesFor(client.id, rows.map((row) => row.id)),
    clientUnreadBySubmission(client.id),
  ]);
  const views = withUnread(withReplyTimes(await readRequests(client.id, rows), replies), unread);
  const since = await activitySince(client.id, lastSeen);
  const unreadTotal = [...unread.values()].reduce((sum, count) => sum + count, 0);

  const name = firstName(client.displayName);
  const primary = projects[0] ?? null;
  const firstVisit = lastSeen === null;

  // What needs a person, in priority order. One action, not a list of badges.
  const attention = primary
    ? primary.readyDeliverables > 0
      ? {
          text: `${primary.readyDeliverables === 1 ? "One delivery is" : `${primary.readyDeliverables} deliveries are`} ready for your review.`,
          href: `/workspace/projects/${primary.id}/deliverables`,
          action: "Review delivery",
        }
      : primary.unreadMessages > 0
        ? {
            text: `${primary.unreadMessages === 1 ? "One message is" : `${primary.unreadMessages} messages are`} waiting from your engineer.`,
            href: "/workspace/requests",
            action: "Read messages",
          }
        : null
    : null;

  // When nothing is new, show the latest update rather than an empty section.
  const updates = since.updates.length
    ? since.updates
    : primary && primary.latestUpdateTitle
      ? [
          {
            id: "latest",
            engagementId: primary.id,
            title: primary.latestUpdateTitle,
            changed: primary.latestUpdateChanged ?? "",
            engineerName: null,
            publishedAt: primary.latestUpdateAt,
          },
        ]
      : [];

  return (
    <div className={styles.workroom}>
      <VisitMarker />

      <Masthead
        eyebrow={
          <>
            Workspace
            <span className={styles.dot} aria-hidden="true" />
            {projects.length} {projects.length === 1 ? "project" : "projects"}
            {unreadTotal ? (
              <>
                <span className={styles.dot} aria-hidden="true" />
                {unreadTotal} unread
              </>
            ) : null}
          </>
        }
        title={name ? `Welcome back, ${name}` : "Your workspace"}
        lede={
          primary ? (
            <>
              <strong>{primary.name}</strong> is {STAGE_LABEL[primary.stage]?.toLowerCase() ?? primary.stage}.
              {primary.nextMilestone
                ? ` Next: ${primary.nextMilestone}${primary.nextMilestoneAt ? `, ${formatLongDay(primary.nextMilestoneAt)}` : ""}.`
                : " Nothing is scheduled next."}
            </>
          ) : (
            "When the studio starts work, your project appears here with its roadmap, updates and deliveries."
          )
        }
      />

      {attention ? (
        <ActionStrip
          label="Needs you"
          text={attention.text}
          href={attention.href}
          action={attention.action}
        />
      ) : null}

      {primary ? (
        <StageRail stage={primary.stage} />
      ) : null}

      <div className={styles.split}>
        <div className={styles.narrative}>
          <SectionRule
            title={
              since.updates.length
                ? firstVisit
                  ? "Since you joined"
                  : "Since your last visit"
                : "Latest update"
            }
            href="/workspace/notifications"
            linkLabel="All activity"
          />
          {updates.length ? (
            updates.map((update) => (
              <article key={update.id} className={styles.entry}>
                <p className={styles.entryDate}>
                  {update.publishedAt ? formatDay(update.publishedAt) : ""}
                </p>
                <div className={styles.entryBody}>
                  <h2 className={styles.entryTitle}>
                    <Link href={`/workspace/projects/${update.engagementId}/updates`}>{update.title}</Link>
                  </h2>
                  <p className={styles.entryText}>{update.changed}</p>
                  <p className={styles.entryByline}>{update.engineerName ?? "The studio"}</p>
                </div>
              </article>
            ))
          ) : (
            <p className={styles.entryText} style={{ padding: "20px 0" }}>
              {firstVisit
                ? "Nothing has been published yet. Your engineer’s updates will appear here."
                : "Nothing new since you were last here."}
            </p>
          )}

          <div style={{ marginTop: 34 }}>
            <SectionRule
              title="Your requests"
              href="/workspace/requests"
              linkLabel={views.length > 4 ? "All requests" : undefined}
            />
            {views.length ? (
              views.slice(0, 4).map((view) => (
                <article key={view.id} className={styles.entry}>
                  <p className={styles.entryDate}>{view.reference}</p>
                  <div className={styles.entryBody}>
                    <h2 className={styles.entryTitle}>
                      <Link href={`/workspace/requests/${view.id}`}>{view.title}</Link>
                    </h2>
                    <p className={styles.entryByline}>
                      {view.line.label}
                      {view.unread ? ` · ${view.unread} unread` : ""}
                    </p>
                  </div>
                </article>
              ))
            ) : (
              <p className={styles.entryText} style={{ padding: "20px 0" }}>
                You have not sent a request yet.{" "}
                <a className={styles.entryLink} href="/contact">
                  Start one
                </a>
              </p>
            )}
          </div>
        </div>

        <aside className={styles.rail}>
          {primary ? (
            <>
              <SectionRule title="At a glance" href={`/workspace/projects/${primary.id}`} linkLabel="Open" />
              <div className={styles.factRow}>
                <span className={styles.factKey}>Stage</span>
                <span className={styles.factValue}>{STAGE_LABEL[primary.stage] ?? primary.stage}</span>
              </div>
              <div className={styles.factRow}>
                <span className={styles.factKey}>Milestones</span>
                <span className={styles.factValue}>
                  {primary.totalMilestones - primary.openMilestones} of {primary.totalMilestones}
                </span>
              </div>
              <div className={styles.factRow}>
                <span className={styles.factKey}>Next</span>
                <span className={styles.factValue}>{primary.nextMilestone ?? "Nothing scheduled"}</span>
              </div>
              <div className={styles.factRow}>
                <span className={styles.factKey}>Target</span>
                <span className={styles.factValue}>{primary.nextMilestoneAt ? formatLongDay(primary.nextMilestoneAt) : "Not set"}</span>
              </div>

              {primary.engineers.length ? (
                <>
                  <div style={{ marginTop: 28 }}>
                    <SectionRule title="Your team" />
                  </div>
                  {primary.engineers.map((engineer) => (
                    <div key={engineer.name} className={styles.teamRow}>
                      <span className={styles.teamName}>{engineer.name}</span>
                      <span className={styles.teamRole}>{engineer.role}</span>
                    </div>
                  ))}
                </>
              ) : null}
            </>
          ) : (
            <>
              <SectionRule title="Get started" />
              <p className={styles.entryText}>
                Send a request and the studio will reply in this workspace.
              </p>
              <Link className={styles.entryLink} href="/contact">
                Start a request
              </Link>
            </>
          )}

          <div style={{ marginTop: 28 }}>
            <SectionRule title="Shortcuts" />
            <div className={styles.factRow}>
              <span className={styles.factKey}>Notifications</span>
              <Link className={styles.factValue} href="/workspace/notifications">
                Open
              </Link>
            </div>
            <div className={styles.factRow}>
              <span className={styles.factKey}>Account</span>
              <Link className={styles.factValue} href="/workspace/account">
                Open
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {projects.length ? (
        <div style={{ marginTop: 48 }}>
          <SectionRule title="Your projects" href="/workspace/projects" linkLabel="All projects" />
          <div className={styles.index}>
            {projects.map((project) => (
              <Link key={project.id} className={styles.indexRow} href={`/workspace/projects/${project.id}`}>
                <span>
                  <span className={styles.indexName}>{project.name}</span>
                  <span className={styles.indexMeta}>
                    <span>{project.reference}</span>
                    {project.nextMilestone ? <span>Next · {project.nextMilestone}</span> : null}
                    {project.nextMilestoneAt ? <span>{formatLongDay(project.nextMilestoneAt)}</span> : null}
                  </span>
                  {project.unreadMessages || project.readyDeliverables ? (
                    <span className={styles.indexFlags}>
                      {project.readyDeliverables ? (
                        <span className={styles.indexFlagHot}>
                          {project.readyDeliverables} ready to review
                        </span>
                      ) : null}
                      {project.unreadMessages ? (
                        <span className={styles.indexFlagHot}>{project.unreadMessages} unread</span>
                      ) : null}
                    </span>
                  ) : null}
                </span>
                <span className={styles.indexSide}>
                  <span className={styles.indexStage}>{STAGE_LABEL[project.stage] ?? project.stage}</span>
                  <span className={styles.indexArrow} aria-hidden="true">
                    →
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
