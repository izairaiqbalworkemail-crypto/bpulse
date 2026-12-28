import { notFound } from "next/navigation";

import { ActionButton, ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { publishUpdate, saveUpdate, withdrawUpdate } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  review: "In review",
  published: "Published",
  corrected: "Corrected",
  withdrawn: "Withdrawn",
};

export default async function ProjectUpdates({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function submit(formData: FormData) {
    "use server";
    return saveUpdate({
      engagementId: id,
      title: String(formData.get("title") ?? ""),
      changed: String(formData.get("changed") ?? ""),
      whyItMatters: String(formData.get("whyItMatters") ?? ""),
      clientCanTest: String(formData.get("clientCanTest") ?? ""),
      technicalNote: String(formData.get("technicalNote") ?? ""),
      evidenceUrl: String(formData.get("evidenceUrl") ?? ""),
      engineerName: String(formData.get("engineerName") ?? ""),
      nextStep: String(formData.get("nextStep") ?? ""),
      status: String(formData.get("status") ?? "draft"),
    });
  }

  async function publish(updateId: string) {
    "use server";
    return publishUpdate({ updateId });
  }

  async function withdraw(updateId: string) {
    "use server";
    return withdrawUpdate({ updateId });
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Write an update</h2>
          <p className={styles.sectionNote}>
            A draft is private. Only publishing puts it in front of the client.
          </p>
        </div>
        <ActionForm action={submit} submitLabel="Save draft">
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="u-title">Title</label>
            <input id="u-title" name="title" className={styles.input} required maxLength={160} placeholder="Checkout screens are ready" />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="u-engineer">Engineer</label>
            <input id="u-engineer" name="engineerName" className={styles.input} maxLength={120} placeholder="Aneeb Iqbal" />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="u-changed">What changed</label>
            <textarea id="u-changed" name="changed" className={styles.textarea} rows={4} required maxLength={4000} placeholder="Plain English. No jargon." />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="u-why">Why it matters</label>
            <textarea id="u-why" name="whyItMatters" className={styles.textarea} rows={2} maxLength={1000} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="u-test">What the client can test</label>
            <textarea id="u-test" name="clientCanTest" className={styles.textarea} rows={2} maxLength={1000} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="u-tech">Technical detail (optional, behind a disclosure)</label>
            <textarea id="u-tech" name="technicalNote" className={styles.textarea} rows={2} maxLength={4000} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="u-evidence">Demonstration link</label>
            <input id="u-evidence" name="evidenceUrl" type="url" className={styles.input} maxLength={400} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="u-next">Next step</label>
            <input id="u-next" name="nextStep" className={styles.input} maxLength={600} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="u-status">State</label>
            <select id="u-status" name="status" className={styles.input} defaultValue="draft">
              <option value="draft">Draft</option>
              <option value="review">Send for review</option>
            </select>
          </div>
        </ActionForm>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Updates</h2>
          <p className={styles.sectionNote}>{project.updates.length} total</p>
        </div>
        {project.updates.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">State</th>
                  <th scope="col">Version</th>
                  <th scope="col">Engineer</th>
                  <th scope="col">Published</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {project.updates.map((update) => (
                  <tr key={update.id}>
                    <td className={styles.cellStrong}>{update.title}</td>
                    <td>
                      <span className={update.status === "published" || update.status === "corrected" ? styles.badgeGood : update.status === "withdrawn" ? styles.badgeQuiet : styles.badge}>
                        {STATUS_LABEL[update.status] ?? update.status}
                      </span>
                    </td>
                    <td>{update.version}</td>
                    <td>{update.engineerName ?? "—"}</td>
                    <td className={styles.cellMute}>{update.publishedAt ? displayDate(update.publishedAt) : "—"}</td>
                    <td className={styles.cellActions}>
                      {update.status !== "published" && update.status !== "corrected" && update.status !== "withdrawn" ? (
                        <ActionButton action={publish.bind(null, update.id)} label="Publish" confirm="Publish this update to every client on the project?" />
                      ) : null}
                      {update.status === "published" || update.status === "corrected" ? (
                        <ActionButton action={publish.bind(null, update.id)} label="Republish" />
                      ) : null}
                      {update.status !== "withdrawn" ? (
                        <ActionButton action={withdraw.bind(null, update.id)} label="Withdraw" tone="danger" confirm="Remove this update from the client workspace?" />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.sectionNote}>No updates yet.</p>
        )}
      </section>
    </>
  );
}
