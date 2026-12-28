import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { createDeliverable, submitDeliverableVersion } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  ready: "Ready for review",
  changes_requested: "Changes requested",
  approved: "Approved",
  superseded: "Superseded",
  withdrawn: "Withdrawn",
  submitted: "Ready for review",
};

export default async function ProjectDeliverables({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function create(formData: FormData) {
    "use server";
    return createDeliverable({
      engagementId: id,
      title: String(formData.get("title") ?? ""),
      summary: String(formData.get("summary") ?? ""),
      milestoneId: String(formData.get("milestoneId") ?? "") || undefined,
    });
  }

  async function submitVersion(deliverableId: string, formData: FormData) {
    "use server";
    return submitDeliverableVersion({
      deliverableId,
      notes: String(formData.get("notes") ?? ""),
      demoUrl: String(formData.get("demoUrl") ?? ""),
    });
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Add a deliverable</h2>
          <p className={styles.sectionNote}>
            A deliverable is the thing the client reviews. Submitting a version
            tells them it is ready.
          </p>
        </div>
        <ActionForm action={create} submitLabel="Create deliverable">
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="d-title">Title</label>
            <input id="d-title" name="title" className={styles.input} required maxLength={160} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="d-milestone">Milestone</label>
            <select id="d-milestone" name="milestoneId" className={styles.input} defaultValue="">
              <option value="">No milestone</option>
              {project.milestones.map((milestone) => (
                <option key={milestone.id} value={milestone.id}>
                  {milestone.title}
                </option>
              ))}
            </select>
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="d-summary">Summary for the client</label>
            <textarea id="d-summary" name="summary" className={styles.textarea} rows={2} maxLength={1200} />
          </div>
        </ActionForm>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Deliverables</h2>
          <p className={styles.sectionNote}>{project.deliverables.length} total</p>
        </div>
        {project.deliverables.length ? (
          <div className={styles.stack}>
            {project.deliverables.map((deliverable) => {
              const versions = project.versions.filter((version) => version.deliverableId === deliverable.id);
              const current = versions[0] ?? null;
              return (
                <div key={deliverable.id} className={styles.detail}>
                  <div className={styles.detailHead}>
                    <div>
                      <p className={styles.detailTitle}>{deliverable.title}</p>
                      <p className={styles.detailMeta}>
                        <span className={deliverable.status === "approved" ? styles.badgeGood : deliverable.status === "ready" ? styles.badgeHot : styles.badge}>
                          {STATUS_LABEL[deliverable.status] ?? deliverable.status}
                        </span>
                        {current ? ` · version ${current.version} · ${STATUS_LABEL[current.status] ?? current.status}` : " · no version submitted"}
                      </p>
                    </div>
                  </div>
                  <div className={styles.detailBody}>
                    {versions.length ? (
                      <ul className={styles.feed}>
                        {versions.map((version) => (
                          <li key={version.id} className={styles.feedItem}>
                            <span className={styles.feedDot} aria-hidden="true" />
                            <div className={styles.feedBody}>
                              <p className={styles.feedText}>
                                Version {version.version} · {STATUS_LABEL[version.status] ?? version.status}
                              </p>
                              <p className={styles.feedMeta}>
                                {version.submittedAt ? displayDate(version.submittedAt) : ""}
                                {version.reviewedAt ? ` · decided ${displayDate(version.reviewedAt)}` : ""}
                                {version.reviewNote ? ` · “${version.reviewNote}”` : ""}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={styles.sectionNote}>No version submitted yet.</p>
                    )}
                    <details style={{ marginTop: 10 }}>
                      <summary className={styles.link}>Submit a new version</summary>
                      <div style={{ marginTop: 8 }}>
                        <ActionForm
                          action={submitVersion.bind(null, deliverable.id)}
                          submitLabel="Submit for review"
                          compact
                        >
                          <input name="notes" className={styles.input} maxLength={3000} placeholder="What changed in this version" />
                          <input name="demoUrl" type="url" className={styles.input} maxLength={400} placeholder="Demonstration link" />
                        </ActionForm>
                      </div>
                    </details>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className={styles.sectionNote}>No deliverables yet.</p>
        )}
      </section>
    </>
  );
}
