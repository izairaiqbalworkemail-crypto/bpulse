import Link from "next/link";
import { notFound } from "next/navigation";

import { DeliveryPreview } from "@/components/admin/DeliveryPreview";
import { ActionForm } from "@/components/admin/ActionForm";
import { deliveryImage } from "@/lib/platform/delivery-media";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import {
  createDeliverable,
  submitDeliverableVersion,
} from "@/lib/platform/admin-actions";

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

export default async function ProjectDeliverables({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  const images = project.documents.filter(deliveryImage);

  async function create(formData: FormData) {
    "use server";
    return createDeliverable({
      engagementId: id,
      title: String(formData.get("title") ?? ""),
      summary: String(formData.get("summary") ?? ""),
      milestoneId: String(formData.get("milestoneId") ?? "") || undefined,
    });
  }

  async function submitVersion(
    deliverableId: string,
    previousVersionId: string | null,
    formData: FormData
  ) {
    "use server";
    return submitDeliverableVersion({
      deliverableId,
      previousVersionId,
      reviewGuide: String(formData.get("reviewGuide") ?? ""),
      walkthroughUrl: String(formData.get("walkthroughUrl") ?? ""),
      screenshotId: String(formData.get("screenshotId") ?? "") || undefined,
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
            Only submitted versions appear in the client workspace.
          </p>
        </div>
        <ActionForm action={create} submitLabel="Create deliverable">
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="d-title">
              Title
            </label>
            <input
              id="d-title"
              name="title"
              className={styles.input}
              style={{ width: "100%" }}
              required
              maxLength={160}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="d-milestone">
              Milestone
            </label>
            <select
              id="d-milestone"
              name="milestoneId"
              className={styles.input}
              style={{ width: "100%" }}
              defaultValue=""
            >
              <option value="">No milestone</option>
              {project.milestones.map((milestone) => (
                <option key={milestone.id} value={milestone.id}>
                  {milestone.title}
                </option>
              ))}
            </select>
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="d-summary">
              Summary for the client
            </label>
            <textarea
              id="d-summary"
              name="summary"
              className={styles.textarea}
              rows={2}
              maxLength={1200}
            />
          </div>
        </ActionForm>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Deliverables</h2>
          <p className={styles.sectionNote}>
            {project.deliverables.length} total
          </p>
        </div>
        {project.deliverables.length ? (
          <div className={styles.stack}>
            {project.deliverables.map((deliverable) => {
              const versions = project.versions.filter(
                (version) => version.deliverableId === deliverable.id
              );
              const current = versions[0] ?? null;
              return (
                <div
                  key={deliverable.id}
                  id={`delivery-${deliverable.id}`}
                  className={styles.detail}
                >
                  <div className={styles.detailHead}>
                    <div>
                      <p className={styles.detailTitle}>{deliverable.title}</p>
                      <p className={styles.detailMeta}>
                        <span
                          className={
                            deliverable.status === "approved"
                              ? styles.badgeGood
                              : deliverable.status === "ready"
                                ? styles.badgeHot
                                : styles.badge
                          }
                        >
                          {STATUS_LABEL[deliverable.status] ??
                            deliverable.status}
                        </span>
                        {deliverable.summary
                          ? ` · ${deliverable.summary}`
                          : null}
                      </p>
                    </div>
                  </div>
                  <div className={styles.detailBody}>
                    {versions.length ? (
                      <ul className={styles.feed}>
                        {versions.map((version) => (
                          <li key={version.id} className={styles.feedItem}>
                            <span
                              className={styles.feedDot}
                              aria-hidden="true"
                            />
                            <div className={styles.feedBody}>
                              <p className={styles.feedText}>
                                Version {version.version} ·{" "}
                                {STATUS_LABEL[version.status] ?? version.status}
                              </p>
                              {version.notes && (
                                <p className={styles.feedText}>
                                  {version.notes}
                                </p>
                              )}
                              {version.reviewGuide && (
                                <p className={styles.feedMeta}>
                                  Review focus · {version.reviewGuide}
                                </p>
                              )}
                              <p className={styles.feedMeta}>
                                {version.submittedAt
                                  ? displayDate(version.submittedAt)
                                  : ""}
                                {version.reviewedAt
                                  ? ` · decided ${displayDate(version.reviewedAt)}`
                                  : ""}
                              </p>
                              {version.reviewNote && (
                                <p
                                  className={styles.feedText}
                                  style={{
                                    whiteSpace: "pre-line",
                                    overflowWrap: "anywhere",
                                  }}
                                >
                                  <strong>Client feedback</strong> ·{" "}
                                  {version.reviewNote}
                                </p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={styles.sectionNote}>
                        No version submitted yet.
                      </p>
                    )}
                    <details style={{ marginTop: 10 }}>
                      <summary className={styles.link}>
                        Submit a new version
                      </summary>
                      <div style={{ marginTop: 8 }}>
                        <ActionForm
                          action={submitVersion.bind(
                            null,
                            deliverable.id,
                            current?.id ?? null
                          )}
                          submitLabel="Submit for review"
                        >
                          <label className={styles.field}>
                            <span className={styles.fieldLabel}>
                              What changed
                            </span>
                            <textarea
                              name="notes"
                              className={styles.textarea}
                              required
                              minLength={2}
                              maxLength={3000}
                              rows={3}
                            />
                          </label>
                          <label className={styles.field}>
                            <span className={styles.fieldLabel}>
                              What should the client check?
                            </span>
                            <textarea
                              name="reviewGuide"
                              className={styles.textarea}
                              required
                              minLength={2}
                              maxLength={1200}
                              rows={3}
                            />
                          </label>
                          <label className={styles.field}>
                            <span className={styles.fieldLabel}>Build URL</span>
                            <input
                              name="demoUrl"
                              type="url"
                              className={styles.input}
                              style={{ width: "100%" }}
                              maxLength={400}
                              placeholder="https://"
                            />
                          </label>
                          <label className={styles.field}>
                            <span className={styles.fieldLabel}>
                              Walkthrough URL
                            </span>
                            <input
                              name="walkthroughUrl"
                              type="url"
                              className={styles.input}
                              style={{ width: "100%" }}
                              maxLength={400}
                              placeholder="https://"
                            />
                          </label>
                          <div className={styles.field}>
                            <label
                              htmlFor={`image-${deliverable.id}`}
                              className={styles.fieldLabel}
                            >
                              Delivery screenshot
                            </label>
                            <select
                              name="screenshotId"
                              id={`image-${deliverable.id}`}
                              className={styles.select}
                              defaultValue=""
                            >
                              <option value="">No screenshot</option>
                              {images.map((image) => (
                                <option key={image.id} value={image.id}>
                                  {image.name} · v{image.version}
                                </option>
                              ))}
                            </select>
                            <Link
                              className={styles.link}
                              href={`/admin/projects/${id}/documents`}
                              target="_blank"
                            >
                              Upload and clear a screenshot
                            </Link>
                          </div>
                          <p className={styles.sectionNote}>
                            {current
                              ? `Version ${current.version + 1} will replace the current review.`
                              : "This will publish version 1."}{" "}
                            Share only client-safe links and images.
                          </p>
                          <DeliveryPreview
                            title={deliverable.title}
                            summary={deliverable.summary}
                            version={(current?.version ?? 0) + 1}
                          />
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
