import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { saveMilestone } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  planned: "Planned",
  active: "In progress",
  awaiting_review: "Waiting on client",
  completed: "Completed",
  blocked: "Blocked",
};

export default async function ProjectMilestones({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function submit(formData: FormData) {
    "use server";
    return saveMilestone({
      engagementId: id,
      title: String(formData.get("title") ?? ""),
      detail: String(formData.get("detail") ?? ""),
      status: String(formData.get("status") ?? "planned"),
      targetAt: String(formData.get("targetAt") ?? ""),
      ownerName: String(formData.get("ownerName") ?? ""),
      dependency: String(formData.get("dependency") ?? ""),
      isEstimate: formData.get("isEstimate") === "on",
      position: Number(formData.get("position") ?? 0),
    });
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Add a milestone</h2>
          <p className={styles.sectionNote}>
            Mark an estimate when the date is not committed. The client sees which
            is which.
          </p>
        </div>
        <ActionForm action={submit} submitLabel="Add milestone">
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="m-title">Title</label>
            <input id="m-title" name="title" className={styles.input} required maxLength={160} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="m-status">Status</label>
            <select id="m-status" name="status" className={styles.input} defaultValue="planned">
              <option value="planned">Planned</option>
              <option value="active">In progress</option>
              <option value="awaiting_review">Waiting on client</option>
              <option value="completed">Completed</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="m-target">Target date</label>
            <input id="m-target" name="targetAt" type="date" className={styles.input} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="m-owner">Owner</label>
            <input id="m-owner" name="ownerName" className={styles.input} maxLength={120} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="m-position">Order</label>
            <input id="m-position" name="position" type="number" className={styles.input} defaultValue={project.milestones.length} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="m-estimate">Estimate</label>
            <select id="m-estimate" name="isEstimate" className={styles.input} defaultValue="off">
              <option value="off">Commitment</option>
              <option value="on">Estimate</option>
            </select>
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="m-detail">Detail</label>
            <textarea id="m-detail" name="detail" className={styles.textarea} rows={2} maxLength={2000} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="m-dependency">Waiting on (customer dependency)</label>
            <input id="m-dependency" name="dependency" className={styles.input} maxLength={400} />
          </div>
        </ActionForm>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Milestones</h2>
          <p className={styles.sectionNote}>
            {project.milestones.filter((milestone) => milestone.status === "completed").length} of{" "}
            {project.milestones.length} complete
          </p>
        </div>
        {project.milestones.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Milestone</th>
                  <th scope="col">Status</th>
                  <th scope="col">Target</th>
                  <th scope="col">Owner</th>
                  <th scope="col">Type</th>
                  <th scope="col">Waiting on</th>
                </tr>
              </thead>
              <tbody>
                {project.milestones.map((milestone) => (
                  <tr key={milestone.id}>
                    <td className={styles.cellStrong}>{milestone.title}</td>
                    <td>
                      <span className={milestone.status === "completed" ? styles.badgeGood : milestone.status === "blocked" || milestone.status === "awaiting_review" ? styles.badgeHot : styles.badge}>
                        {STATUS_LABEL[milestone.status] ?? milestone.status}
                      </span>
                    </td>
                    <td className={styles.cellMute}>{milestone.targetAt ? displayDate(milestone.targetAt) : "—"}</td>
                    <td>{milestone.ownerName ?? "—"}</td>
                    <td>{milestone.isEstimate ? "Estimate" : "Commitment"}</td>
                    <td className={styles.cellMute}>{milestone.dependency ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.sectionNote}>No milestones yet.</p>
        )}
      </section>
    </>
  );
}
