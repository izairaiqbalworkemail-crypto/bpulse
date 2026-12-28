import { notFound } from "next/navigation";

import { SectionRule } from "@/components/workspace/Workroom";
import { currentClient } from "@/lib/workspace/security";
import { formatDay } from "@/lib/workspace/format";
import { getProjectRoadmap } from "@/lib/platform/queries";
import Access from "../../../Access";
import styles from "../../../workspace.module.css";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  planned: "Planned",
  active: "In progress",
  awaiting_review: "Waiting on you",
  completed: "Completed",
  blocked: "Blocked",
};

const STATUS_CLASS: Record<string, string> = {
  completed: "milestoneStatusDone",
  active: "milestoneStatusActive",
  awaiting_review: "milestoneStatusWaiting",
  blocked: "milestoneStatusWaiting",
};

export default async function RoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectRoadmap(client.id, id);
  if (!data) notFound();

  const { milestones } = data;
  const done = milestones.filter((milestone) => milestone.status === "completed").length;
  const blocked = milestones.filter((milestone) => milestone.status === "blocked").length;
  const waiting = milestones.filter((milestone) => milestone.status === "awaiting_review").length;

  return (
    <div>
      <SectionRule title="Roadmap" />
      <p className={styles.entryText} style={{ padding: "14px 0 10px" }}>
        {milestones.length
          ? `${done} of ${milestones.length} milestones complete`
          : "No milestones have been published yet."}
        {blocked ? ` · ${blocked} blocked` : ""}
        {waiting ? ` · ${waiting} waiting on you` : ""}
      </p>

      {milestones.length ? (
        <ol className={styles.milestoneList}>
          {milestones.map((milestone) => (
            <li key={milestone.id} className={styles.milestoneItem}>
              <div>
                <h2 className={styles.milestoneTitle}>{milestone.title}</h2>
                {milestone.detail ? <p className={styles.milestoneDetail}>{milestone.detail}</p> : null}
                <p className={styles.milestoneMeta}>
                  {milestone.isEstimate ? "Estimate" : "Commitment"}
                  {milestone.targetAt ? ` · ${formatDay(milestone.targetAt)}` : ""}
                  {milestone.completedAt ? ` · completed ${formatDay(milestone.completedAt)}` : ""}
                  {milestone.ownerName ? ` · ${milestone.ownerName}` : ""}
                </p>
                {milestone.dependency ? (
                  <p className={styles.milestoneDependency}>Waiting on: {milestone.dependency}</p>
                ) : null}
              </div>
              <span className={`${styles.milestoneStatus} ${styles[STATUS_CLASS[milestone.status] ?? ""] ?? ""}`}>
                {STATUS_LABEL[milestone.status] ?? milestone.status}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.entryText} style={{ padding: "18px 0" }}>
          Once the studio agrees the milestones with you, they appear here with
          their target dates. An estimate is marked as an estimate; a commitment
          is marked as a commitment.
        </p>
      )}
    </div>
  );
}
