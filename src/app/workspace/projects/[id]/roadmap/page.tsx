import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { Icon } from "@/components/workspace/Icon";
import { ProjectQuestion } from "@/components/workspace/ProjectQuestion";
import { currentClient } from "@/lib/workspace/security";
import { formatLongDay } from "@/lib/workspace/format";
import { getProjectRoadmap } from "@/lib/platform/queries";
import { milestoneSummary } from "@/lib/platform/milestone-summary";
import { getDb } from "@/lib/db";
import { deliverables, projectUpdates } from "@/lib/db/schema";
import Access from "../../../Access";
import styles from "./roadmap.module.css";

export const dynamic = "force-dynamic";

export default async function RoadmapPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectRoadmap(client.id, id);
  if (!data) notFound();

  const { milestones, engagement } = data;
  if (!milestones.length) {
    return (
      <section>
        <p className={styles.empty}>
          Agreed milestones, owners and dates will appear here when your team
          publishes the schedule.
        </p>
        <ProjectQuestion engagementId={id} context="Project schedule" />
      </section>
    );
  }

  const [updates, ready] = await Promise.all([
    getDb()
      .select({
        id: projectUpdates.id,
        milestoneId: projectUpdates.milestoneId,
        version: projectUpdates.version,
        title: projectUpdates.title,
      })
      .from(projectUpdates)
      .where(
        and(
          eq(projectUpdates.engagementId, id),
          inArray(projectUpdates.status, ["published", "corrected"])
        )
      ),
    getDb()
      .select({
        id: deliverables.id,
        title: deliverables.title,
        milestoneId: deliverables.milestoneId,
      })
      .from(deliverables)
      .where(
        and(eq(deliverables.engagementId, id), eq(deliverables.status, "ready"))
      ),
  ]);
  const now = new Date();
  const { timeZone } = engagement;
  const done = milestones.filter((item) => item.status === "completed").length;

  return (
    <section className={styles.roadmap}>
      <div className={styles.overview}>
        <strong>
          {done} of {milestones.length} milestones complete
        </strong>
        <span>Dates in {timeZone.replaceAll("_", " ")}</span>
        <progress
          value={done}
          max={milestones.length}
          aria-label="Milestones completed"
        />
      </div>
      <ol className={styles.timeline}>
        {milestones.map((item, index) => {
          const summary = milestoneSummary(item, timeZone, now);
          const complete = item.status === "completed";
          const waiting = item.status === "awaiting_review";
          const attention =
            summary.delayed || waiting || item.status === "blocked";
          const journal = updates.filter((u) => u.milestoneId === item.id);
          const review = ready.filter((row) => row.milestoneId === item.id);
          const completed =
            complete &&
            item.completedAt?.toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone,
            });
          return (
            <li
              key={item.id}
              id={`milestone-${item.id}`}
              className={styles.step}
              data-state={
                complete ? "done" : attention ? "attention" : item.status
              }
            >
              <span className={styles.marker} aria-hidden="true">
                {complete ? <Icon name="check" /> : index + 1}
              </span>
              <div className={styles.card}>
                <div className={styles.topline}>
                  <span className={styles.tag}>{summary.label}</span>
                  {summary.delayed && waiting && <span>Awaiting client</span>}
                  {summary.delayed && item.status === "active" && (
                    <span>In progress</span>
                  )}
                  {summary.delayed && item.status === "blocked" && (
                    <span>Blocked</span>
                  )}
                  {(completed || summary.date) && (
                    <span className={styles.date}>
                      {completed || summary.date}
                    </span>
                  )}
                </div>
                <h2>{item.title}</h2>
                {item.ownerName && (
                  <p className={styles.owner}>Led by {item.ownerName}</p>
                )}

                {item.delayReason && (
                  <p>
                    <strong>Reason for delay</strong> · {item.delayReason}
                  </p>
                )}
                {!complete && item.recoveryPlan && (
                  <p>
                    <strong>Recovery plan</strong> · {item.recoveryPlan}
                  </p>
                )}
                {summary.revised && item.previousTargetAt && (
                  <p className={styles.revised}>
                    <strong>
                      {item.targetAt
                        ? "Revised delivery date"
                        : "Date under review"}
                    </strong>
                    {" · "}Previously {formatLongDay(item.previousTargetAt)}
                    {item.revisionReason &&
                      item.revisionReason !== item.delayReason && (
                        <span>{item.revisionReason}</span>
                      )}
                  </p>
                )}
                {!complete && item.dependency && (
                  <p>
                    <strong>Depends on</strong> · {item.dependency}
                  </p>
                )}
                {!complete && item.clientAction && (
                  <p className={styles.action}>
                    <strong>Your next step</strong> · {item.clientAction}
                  </p>
                )}
                {!item.detail && !journal.length && !review.length ? (
                  <div className={styles.links}>
                    <ProjectQuestion engagementId={id} context={item.title} />
                  </div>
                ) : (
                  <details
                    className={styles.detail}
                    open={attention || item.status === "active"}
                  >
                    <summary>
                      {journal.length
                        ? "Details and updates"
                        : "Milestone details"}
                    </summary>
                    {item.detail && <p>{item.detail}</p>}
                    <div className={styles.links}>
                      {review.map((row) => (
                        <Link
                          key={row.id}
                          href={`/workspace/projects/${id}/deliverables#delivery-${row.id}`}
                        >
                          Review {row.title} <Icon name="arrow" />
                        </Link>
                      ))}
                      {journal.map((u) => (
                        <Link
                          key={u.id}
                          href={`/workspace/projects/${id}/updates#update-${u.id}-v${u.version}`}
                        >
                          <Icon name="updates" />
                          {u.title}
                        </Link>
                      ))}
                      <ProjectQuestion engagementId={id} context={item.title} />
                    </div>
                  </details>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
