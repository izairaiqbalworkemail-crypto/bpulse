import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { saveHandoverItem } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

const AREAS = [
  ["repository", "Source repository"],
  ["hosting", "Hosting"],
  ["domain", "Domain"],
  ["accounts", "Application accounts"],
  ["database", "Database"],
  ["documentation", "Documentation"],
  ["third_party", "Third-party services"],
  ["deployment", "Deployment"],
  ["maintenance", "Maintenance"],
  ["issues", "Outstanding issues"],
] as const;

const STATUS_LABEL: Record<string, string> = {
  pending: "Not started",
  in_progress: "In progress",
  transferred: "Transferred",
  not_applicable: "Not applicable",
};

export default async function ProjectHandover({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();
  const nextPosition = project.handover.length;

  async function submit(formData: FormData) {
    "use server";
    return saveHandoverItem({
      engagementId: id,
      area: String(formData.get("area") ?? "documentation"),
      label: String(formData.get("label") ?? ""),
      ownerParty: String(formData.get("ownerParty") ?? ""),
      status: String(formData.get("status") ?? "pending"),
      instructions: String(formData.get("instructions") ?? ""),
      credentialRef: String(formData.get("credentialRef") ?? ""),
      position: nextPosition,
    });
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Add a handover item</h2>
          <p className={styles.sectionNote}>
            Reference the credential manager. Never write a password or an API
            key here.
          </p>
        </div>
        <ActionForm action={submit} submitLabel="Add item">
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="h-area">Area</label>
            <select id="h-area" name="area" className={styles.input}>
              {AREAS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="h-label">Label</label>
            <input id="h-label" name="label" className={styles.input} required maxLength={160} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="h-owner">Responsible party</label>
            <input id="h-owner" name="ownerParty" className={styles.input} maxLength={160} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="h-status">Status</label>
            <select id="h-status" name="status" className={styles.input} defaultValue="pending">
              <option value="pending">Not started</option>
              <option value="in_progress">In progress</option>
              <option value="transferred">Transferred</option>
              <option value="not_applicable">Not applicable</option>
            </select>
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="h-instructions">Instructions</label>
            <textarea id="h-instructions" name="instructions" className={styles.textarea} rows={2} maxLength={4000} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="h-cred">Credential reference</label>
            <input id="h-cred" name="credentialRef" className={styles.input} maxLength={200} placeholder="1password://engineering/repo" />
          </div>
        </ActionForm>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Handover</h2>
          <p className={styles.sectionNote}>
            {project.handover.filter((item) => item.status === "transferred").length} of{" "}
            {project.handover.length} transferred
          </p>
        </div>
        {project.handover.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Area</th>
                  <th scope="col">Label</th>
                  <th scope="col">Responsible</th>
                  <th scope="col">Status</th>
                  <th scope="col">Credentials</th>
                  <th scope="col">Updated</th>
                </tr>
              </thead>
              <tbody>
                {project.handover.map((item) => (
                  <tr key={item.id}>
                    <td>{item.area.replace(/_/g, " ")}</td>
                    <td className={styles.cellStrong}>{item.label}</td>
                    <td>{item.ownerParty ?? "—"}</td>
                    <td>
                      <span className={item.status === "transferred" ? styles.badgeGood : item.status === "in_progress" ? styles.badge : styles.badgeQuiet}>
                        {STATUS_LABEL[item.status] ?? item.status}
                      </span>
                    </td>
                    <td className={styles.cellMono}>{item.credentialRef ?? "—"}</td>
                    <td className={styles.cellMute}>{displayDate(item.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.sectionNote}>No handover items yet.</p>
        )}
      </section>
    </>
  );
}
