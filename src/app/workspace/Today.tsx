import Link from "next/link";
import { Icon } from "@/components/workspace/Icon";
import { milestoneSummary } from "@/lib/platform/milestone-summary";
import {
  type activitySince,
  type listClientProjects,
} from "@/lib/platform/queries";
import { formatDateTime } from "@/lib/workspace/format";
import s from "./flow.module.css";

export function Today({
  since,
  recent,
  projects,
}: {
  since: Date | null;
  recent: Awaited<ReturnType<typeof activitySince>> | null;
  projects: Awaited<ReturnType<typeof listClientProjects>>;
}) {
  return (
    <section className={s.today} aria-label="Today">
      <header>
        <h2>Today</h2>
        <Link href="/workspace/inbox">
          Open inbox <Icon name="arrow" />
        </Link>
      </header>
      {projects.map((p) => {
        const root = "/workspace/projects/" + p.id;
        const timing =
          p.nextStatus &&
          milestoneSummary(
            {
              status: p.nextStatus,
              targetAt: p.nextMilestoneAt,
              isEstimate: p.nextEstimate,
            },
            p.timeZone
          );
        return (
          <div className={s.project} key={p.id}>
            <Link href={root}>
              <strong>{p.name}</strong>
              <small>
                {p.latestUpdateAt
                  ? "Updated " + formatDateTime(p.latestUpdateAt)
                  : "No published updates yet"}
              </small>
            </Link>
            {timing && (
              <Link href={root + "/roadmap"}>
                <strong>{p.nextMilestone}</strong>
                <small>
                  {[timing.label, timing.date, p.nextReason]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </Link>
            )}
            <div>
              {p.readyDeliverables > 0 && (
                <Link href={root + "/deliverables"}>
                  Review deliveries ({p.readyDeliverables})
                </Link>
              )}
              {p.unreadMessages > 0 && (
                <Link href="/workspace/inbox">{p.unreadMessages} unread</Link>
              )}
            </div>
          </div>
        );
      })}
      {recent && since && (
        <div className={s.changes}>
          <h3>Since {formatDateTime(since)}</h3>
          {recent.messages > 0 && (
            <Link href="/workspace/inbox">
              {recent.messages} new unread studio messages
            </Link>
          )}
          {recent.updates.map((u) => (
            <Link
              key={u.id}
              href={
                "/workspace/projects/" +
                u.engagementId +
                "/updates#update-" +
                u.id +
                "-v" +
                u.version
              }
            >
              {u.title} · {projects.find((p) => p.id === u.engagementId)?.name}
            </Link>
          ))}
          {!recent.updates.length && !recent.messages && (
            <span>
              No new journal entries or unread replies since your last visit.
            </span>
          )}
        </div>
      )}
    </section>
  );
}
