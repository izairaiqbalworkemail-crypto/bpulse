import { ReviewHero } from "@/components/workspace/ReviewHero";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EngagementSettingsForm } from "@/components/admin/EngagementSettingsForm";
import { displayDate, plural } from "@/lib/admin/format";
import { ActionForm } from "@/components/admin/ActionForm";
import { linkSubmission } from "@/lib/platform/admin-actions";
import { deliveryImage } from "@/lib/platform/delivery-media";
import { getProjectAdmin, listUnlinkedSubmissions } from "@/lib/platform/admin-queries";

import styles from "../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectOverview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, unlinked] = await Promise.all([getProjectAdmin(id), listUnlinkedSubmissions()]);
  async function connect(form: FormData) {
    "use server";
    return linkSubmission({ engagementId: id, submissionId: String(form.get("submissionId")) });
  }
  if (!project) notFound();

  const {
    engagement,
    milestones,
    updates,
    deliverables,
    documents,
    decisions,
    articles,
    handover,
    people,
    requests,
  } = project;
  const eligible = unlinked.filter((item) => people.some((person) => person.clientId === item.clientId));
  const published = updates.filter(
    (update) => update.status === "published" || update.status === "corrected"
  );
  const drafts = updates.filter((update) => update.status === "draft" || update.status === "review");
  const ready = deliverables.filter((deliverable) => deliverable.status === "ready");
  const openMilestones = milestones.filter((milestone) => milestone.status !== "completed");

  return (
    <div className={styles.split}>
      <div className={styles.detail}>
        <details className={styles.section}>
          <summary className={styles.link}>Preview client workspace</summary>
          <p className={styles.sectionNote}>
            Shows the featured delivery or update. Client actions are disabled in this preview.
          </p>
          <ReviewHero data={project} preview />
        </details>
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>The project at a glance</h2>
          </div>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Milestones</span>
              <span className={styles.statValue}>
                {milestones.length - openMilestones.length} / {milestones.length}
              </span>
              <span className={styles.statNote}>complete</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Published updates</span>
              <span className={styles.statValue}>{published.length}</span>
              <span className={styles.statNote}>
                {drafts.length ? `${drafts.length} in draft` : "none in draft"}
              </span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Ready for review</span>
              <span className={styles.statValue}>{ready.length}</span>
              <span className={styles.statNote}>
                {ready.length ? "waiting on the client" : "nothing waiting"}
              </span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Documents</span>
              <span className={styles.statValue}>
                {documents.filter((doc) => doc.status === "available").length}
              </span>
              <span className={styles.statNote}>
                {documents.filter((doc) => doc.status === "quarantined").length} awaiting review
              </span>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Project settings</h2>
            <p className={styles.sectionNote}>
              Changing visibility to internal immediately hides the project from every client.
            </p>
          </div>
          <EngagementSettingsForm
            engagement={{
              id: engagement.id,
              name: engagement.name,
              summary: engagement.summary,
              stage: engagement.stage,
              visibility: engagement.visibility,
              keptProjectRef: engagement.keptProjectRef,
              coverId: engagement.coverId,
              timeZone: engagement.timeZone,
              images: documents
                .filter(deliveryImage)
                .map((doc) => ({ id: doc.id, name: doc.name + " · v" + doc.version })),
              targetAt: engagement.targetAt ? engagement.targetAt.toISOString() : null,
            }}
          />
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Linked requests</h2>
            <p className={styles.sectionNote}>{plural(requests.length, "request")}</p>
          </div>
          {eligible.length > 0 && (
            <ActionForm action={connect} compact submitLabel="Link request">
              <select name="submissionId" aria-label="Unlinked request" required className={styles.input}>
                {eligible.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.email} · {row.type} · {displayDate(row.createdAt)}
                  </option>
                ))}
              </select>
            </ActionForm>
          )}
          {requests.length ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Request</th>
                    <th scope="col">Status</th>
                    <th scope="col">Outcome</th>
                    <th scope="col">Linked</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((request) => (
                    <tr key={request.submissionId}>
                      <td data-field="Request" className={styles.cellMono}>{request.type}</td>
                      <td data-field="Status">{request.status}</td>
                      <td data-field="Outcome">{request.outcome}</td>
                      <td data-field="Linked" className={styles.cellMute}>{displayDate(request.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={styles.sectionNote}>No request is linked to this project yet.</p>
          )}
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Recent work</h2>
          </div>
          <div className={styles.feed}>
            {updates.slice(0, 5).map((update) => (
              <div key={update.id} className={styles.feedItem}>
                <span className={styles.feedDot} aria-hidden="true" />
                <div className={styles.feedBody}>
                  <p className={styles.feedText}>{update.title}</p>
                  <p className={styles.feedMeta}>
                    {update.status} · {displayDate(update.createdAt)}
                  </p>
                </div>
              </div>
            ))}
            {decisions.slice(0, 3).map((record) => (
              <div key={record.id} className={styles.feedItem}>
                <span className={styles.feedDot} aria-hidden="true" />
                <div className={styles.feedBody}>
                  <p className={styles.feedText}>{record.decision}</p>
                  <p className={styles.feedMeta}>decision · {record.status}</p>
                </div>
              </div>
            ))}
            {!updates.length && !decisions.length ? (
              <p className={styles.sectionNote}>Nothing recorded yet.</p>
            ) : null}
          </div>
        </section>
      </div>

      <aside className={styles.detail}>
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Sections</h2>
          </div>
          <ul className={styles.feed}>
            {[
              ["updates", "Updates", updates.length],
              ["milestones", "Milestones", milestones.length],
              ["deliverables", "Deliverables", deliverables.length],
              ["documents", "Documents", documents.length],
              ["decisions", "Decisions", decisions.length],
              ["handbook", "Handbook", articles.length],
              ["handover", "Handover", handover.length],
              ["people", "People", people.length],
            ].map(([segment, label, count]) => (
              <li key={String(segment)}>
                <Link className={styles.link} href={`/admin/projects/${engagement.id}/${segment}`}>
                  {label} · {count}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
