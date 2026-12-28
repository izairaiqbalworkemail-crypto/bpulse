import Link from "next/link";
import { notFound } from "next/navigation";

import { ReviewHero } from "@/components/workspace/ReviewHero";
import { SectionRule } from "@/components/workspace/Workroom";
import { currentClient } from "@/lib/workspace/security";
import { formatDay } from "@/lib/workspace/format";
import { getProjectOverview } from "@/lib/platform/queries";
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

  const { engagement, milestones, updates, deliverables, versions, engineers, decisions } = data;

  const done = milestones.filter((milestone) => milestone.status === "completed").length;
  const open = milestones.filter((milestone) => milestone.status !== "completed");
  const next = open[0] ?? null;

  // The one object that needs a person. Everything else is context.
  const waiting = deliverables.find(
    (deliverable) => deliverable.status === "ready" || deliverable.status === "changes_requested",
  );
  const waitingVersion = waiting
    ? versions.find((version) => version.deliverableId === waiting.id) ?? null
    : null;
  const latest = updates[0] ?? null;

  return (
    <div className={styles.workroom}>
      <ReviewHero
        engagementId={engagement.id}
        deliverable={waiting ?? null}
        version={waitingVersion ?? null}
        update={
          latest
            ? {
                title: latest.title,
                changed: latest.changed,
                clientCanTest: latest.clientCanTest,
                engineerName: latest.engineerName,
                publishedAt: latest.publishedAt,
              }
            : null
        }
      />

      <div className={styles.trio}>
        <section className={styles.trioCell}>
          <p className={styles.trioLabel}>Progress</p>
          <p className={styles.trioTitle}>
            {done} of {milestones.length} milestones complete
          </p>
          <div className={styles.trioBar} aria-hidden="true">
            <span style={{ width: milestones.length ? `${(done / milestones.length) * 100}%` : "0%" }} />
          </div>
          <p className={styles.trioMeta}>
            {open.length ? `${open.length} still open` : "All milestones complete"}
          </p>
        </section>

        <section className={styles.trioCell}>
          <p className={styles.trioLabel}>What is next</p>
          {next ? (
            <>
              <p className={styles.trioTitle}>{next.title}</p>
              <p className={styles.trioText}>
                {next.isEstimate ? "Estimate" : "Commitment"}
                {next.targetAt ? ` · ${formatDay(next.targetAt)}` : ""}
                {next.ownerName ? ` · ${next.ownerName}` : ""}
              </p>
              {next.dependency ? <p className={styles.trioWarn}>Waiting on: {next.dependency}</p> : null}
            </>
          ) : (
            <p className={styles.trioText}>Nothing is scheduled next.</p>
          )}
        </section>

        <section className={styles.trioCell}>
          <p className={styles.trioLabel}>Your team</p>
          {engineers.length ? (
            engineers.map((engineer) => (
              <p key={engineer.name} className={styles.trioPerson}>
                <span>{engineer.name}</span>
                <span className={styles.trioRole}>{engineer.role}</span>
              </p>
            ))
          ) : (
            <p className={styles.trioText}>The studio will name your engineers here.</p>
          )}
        </section>
      </div>

      <div className={styles.split}>
        <div className={styles.narrative}>
          <SectionRule
            title="Recent updates"
            href={`/workspace/projects/${engagement.id}/updates`}
            linkLabel={updates.length > 2 ? "All updates" : undefined}
          />
          {updates.length ? (
            updates.slice(0, 3).map((update) => (
              <article key={update.id} className={styles.entry}>
                <p className={styles.entryDate}>{update.publishedAt ? formatDay(update.publishedAt) : ""}</p>
                <div className={styles.entryBody}>
                  <h2 className={styles.entryTitle}>{update.title}</h2>
                  <p className={styles.entryText}>{update.changed}</p>
                  <p className={styles.entryByline}>{update.engineerName ?? "The studio"}</p>
                </div>
              </article>
            ))
          ) : (
            <p className={styles.entryText} style={{ padding: "20px 0" }}>
              No updates have been published yet.
            </p>
          )}

          <div style={{ marginTop: 36 }}>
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
            <span className={styles.factKey}>Target</span>
            <span className={styles.factValue}>
              {next?.targetAt ? formatDay(next.targetAt) : "Not set"}
            </span>
          </div>

          <div style={{ marginTop: 28 }}>
            <SectionRule title="Project" />
            <div className={styles.factRow}>
              <span className={styles.factKey}>Roadmap</span>
              <Link className={styles.factValue} href={`/workspace/projects/${engagement.id}/roadmap`}>
                Open
              </Link>
            </div>
            <div className={styles.factRow}>
              <span className={styles.factKey}>Documents</span>
              <Link className={styles.factValue} href={`/workspace/projects/${engagement.id}/documents`}>
                Open
              </Link>
            </div>
            <div className={styles.factRow}>
              <span className={styles.factKey}>Decisions</span>
              <Link className={styles.factValue} href={`/workspace/projects/${engagement.id}/decisions`}>
                {decisions.length}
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
