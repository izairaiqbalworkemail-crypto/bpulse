import Link from "next/link";
import { notFound } from "next/navigation";

import { currentClient } from "@/lib/workspace/security";
import { formatDay, formatLongDay } from "@/lib/workspace/format";
import { getProjectOverview } from "@/lib/platform/queries";
import { ActionStrip, SectionRule, StageRail } from "@/components/workspace/Workroom";
import Access from "../../Access";
import styles from "../../workspace.module.css";

export const dynamic = "force-dynamic";

const STAGE_LABEL: Record<string, string> = {
  scoping: "Scoping",
  active: "In progress",
  paused: "Paused",
  completed: "Completed",
  archived: "Closed",
};

const MILESTONE_LABEL: Record<string, string> = {
  planned: "Planned",
  active: "In progress",
  awaiting_review: "Waiting on you",
  completed: "Completed",
  blocked: "Blocked",
};

const DELIVERY_LABEL: Record<string, string> = {
  draft: "Draft",
  ready: "Ready for review",
  changes_requested: "Changes requested",
  approved: "Approved",
  superseded: "Superseded",
  withdrawn: "Withdrawn",
};

export default async function ProjectOverview({ params }: { params: Promise<{ id: string }> }) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectOverview(client.id, id);
  if (!data) notFound();

  const { engagement, milestones, updates, deliverables, engineers, documentCount, decisions } = data;

  const done = milestones.filter((milestone) => milestone.status === "completed").length;
  const open = milestones.filter((milestone) => milestone.status !== "completed");
  const next = open[0] ?? null;
  const needsYou = deliverables.filter(
    (deliverable) => deliverable.status === "ready" || deliverable.status === "changes_requested",
  );
  const first = needsYou[0] ?? null;

  return (
    <div className={styles.workroom}>
      {first ? (
        <ActionStrip
          label={first.status === "ready" ? "Needs you" : "Changes requested"}
          text={
            first.status === "ready"
              ? `${first.title} is ready for your review.`
              : `${first.title} came back with requested changes.`
          }
          href={`/workspace/projects/${engagement.id}/deliverables`}
          action={first.status === "ready" ? "Review delivery" : "See the note"}
        />
      ) : null}

      <StageRail stage={engagement.stage} />

      <div className={styles.split}>
        <div className={styles.narrative}>
          <SectionRule
            title="Latest updates"
            href={`/workspace/projects/${engagement.id}/updates`}
            linkLabel={updates.length > 3 ? "All updates" : undefined}
          />
          {updates.length ? (
            updates.slice(0, 4).map((update) => (
              <article key={update.id} className={styles.entry}>
                <p className={styles.entryDate}>
                  {update.publishedAt ? formatDay(update.publishedAt) : ""}
                </p>
                <div className={styles.entryBody}>
                  <h2 className={styles.entryTitle}>{update.title}</h2>
                  <p className={styles.entryText}>{update.changed}</p>
                  {update.clientCanTest ? (
                    <p className={styles.entryText}>
                      <strong>What you can test.</strong> {update.clientCanTest}
                    </p>
                  ) : null}
                  <p className={styles.entryByline}>
                    {update.engineerName ?? "The studio"}
                    {update.status === "corrected" ? " · corrected" : ""}
                  </p>
                </div>
              </article>
            ))
          ) : (
            <p className={styles.entryText} style={{ padding: "20px 0" }}>
              No updates have been published yet. Your engineer’s updates appear here.
            </p>
          )}

          <div style={{ marginTop: 34 }}>
            <SectionRule
              title="Deliveries"
              href={`/workspace/projects/${engagement.id}/deliverables`}
              linkLabel={deliverables.length > 3 ? "All deliveries" : undefined}
            />
            {deliverables.length ? (
              deliverables.slice(0, 4).map((deliverable) => (
                <article key={deliverable.id} className={styles.entry}>
                  <p className={styles.entryDate}>{DELIVERY_LABEL[deliverable.status] ?? deliverable.status}</p>
                  <div className={styles.entryBody}>
                    <h2 className={styles.entryTitle}>{deliverable.title}</h2>
                    {deliverable.summary ? <p className={styles.entryText}>{deliverable.summary}</p> : null}
                    <p className={styles.entryByline}>Delivery</p>
                  </div>
                </article>
              ))
            ) : (
              <p className={styles.entryText} style={{ padding: "20px 0" }}>
                Nothing has been submitted for review yet.
              </p>
            )}
          </div>
        </div>

        <aside className={styles.rail}>
          <SectionRule title="At a glance" />
          <div className={styles.factRow}>
            <span className={styles.factKey}>Stage</span>
            <span className={styles.factValue}>{STAGE_LABEL[engagement.stage] ?? engagement.stage}</span>
          </div>
          <div className={styles.factRow}>
            <span className={styles.factKey}>Milestones</span>
            <span className={styles.factValue}>
              {done} of {milestones.length}
            </span>
          </div>
          <div className={styles.factRow}>
            <span className={styles.factKey}>{next?.isEstimate ? "Estimate" : "Next"}</span>
            <span className={styles.factValue}>{next ? next.title : "Nothing scheduled"}</span>
          </div>
          <div className={styles.factRow}>
            <span className={styles.factKey}>Target</span>
            <span className={styles.factValue}>
              {next?.targetAt ? formatLongDay(next.targetAt) : "Not set"}
            </span>
          </div>
          {next?.dependency ? (
            <div className={styles.factRow}>
              <span className={styles.factKey}>Waiting on</span>
              <span className={styles.factValue}>{next.dependency}</span>
            </div>
          ) : null}

          {engineers.length ? (
            <>
              <div style={{ marginTop: 28 }}>
                <SectionRule title="Your team" />
              </div>
              {engineers.map((engineer) => (
                <div key={engineer.name} className={styles.teamRow}>
                  <span className={styles.teamName}>{engineer.name}</span>
                  <span className={styles.teamRole}>{engineer.role}</span>
                </div>
              ))}
            </>
          ) : null}

          <div style={{ marginTop: 28 }}>
            <SectionRule title="Project" />
            <div className={styles.factRow}>
              <span className={styles.factKey}>Files</span>
              <Link className={styles.factValue} href={`/workspace/projects/${engagement.id}/documents`}>
                {documentCount}
              </Link>
            </div>
            <div className={styles.factRow}>
              <span className={styles.factKey}>Decisions</span>
              <Link className={styles.factValue} href={`/workspace/projects/${engagement.id}/decisions`}>
                {decisions.length}
              </Link>
            </div>
            <div className={styles.factRow}>
              <span className={styles.factKey}>Roadmap</span>
              <Link className={styles.factValue} href={`/workspace/projects/${engagement.id}/roadmap`}>
                Open
              </Link>
            </div>
            <div className={styles.factRow}>
              <span className={styles.factKey}>Handbook</span>
              <Link className={styles.factValue} href={`/workspace/projects/${engagement.id}/handbook`}>
                Open
              </Link>
            </div>
            <div className={styles.factRow}>
              <span className={styles.factKey}>Handover</span>
              <Link className={styles.factValue} href={`/workspace/projects/${engagement.id}/handover`}>
                Open
              </Link>
            </div>
          </div>

          {milestones.length ? (
            <>
              <div style={{ marginTop: 28 }}>
                <SectionRule title="Milestones" href={`/workspace/projects/${engagement.id}/roadmap`} linkLabel="Roadmap" />
              </div>
              {milestones.slice(0, 5).map((milestone) => (
                <div key={milestone.id} className={styles.milestoneRow}>
                  <span className={styles.milestoneRowTitle}>{milestone.title}</span>
                  <span className={styles.milestoneRowStatus}>
                    {MILESTONE_LABEL[milestone.status] ?? milestone.status}
                  </span>
                </div>
              ))}
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
