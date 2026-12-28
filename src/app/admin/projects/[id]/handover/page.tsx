import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { saveHandoverItem } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";
import panel from "@/components/admin/ProjectAuthoring.module.css";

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

  async function submit(
    recordId: string | undefined,
    expectedRevision: string | undefined,
    formData: FormData
  ) {
    "use server";
    return saveHandoverItem({
      engagementId: id,
      id: recordId,
      expectedRevision,
      area: String(formData.get("area") ?? "documentation"),
      label: String(formData.get("label") ?? ""),
      ownerParty: String(formData.get("ownerParty") ?? ""),
      status: String(formData.get("status") ?? "pending"),
      instructions: String(formData.get("instructions") ?? ""),
      credentialRef: String(formData.get("credentialRef") ?? ""),
      position: Number(formData.get("position") ?? nextPosition),
    });
  }

  const entries = project.handover;
  function editor(entry?: (typeof entries)[number]) {
    const fieldId = (key: string) => (entry ? key + "-" + entry.id : key);
    return (
      <ActionForm
        action={submit.bind(null, entry?.id, entry?.updatedAt.toISOString())}
        className={panel.editor}
        resetOnSuccess={!entry}
        submitLabel={entry ? "Save handover item" : "Add item"}
      >
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("h-area")}>
            Area
          </label>
          <select
            id={fieldId("h-area")}
            name="area"
            defaultValue={entry?.area ?? AREAS[0][0]}
            className={styles.input}
          >
            {AREAS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("h-label")}>
            Label
          </label>
          <input
            id={fieldId("h-label")}
            name="label"
            defaultValue={entry?.label ?? ""}
            className={styles.input}
            required
            maxLength={160}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("h-owner")}>
            Responsible party
          </label>
          <input
            id={fieldId("h-owner")}
            name="ownerParty"
            defaultValue={entry?.ownerParty ?? ""}
            className={styles.input}
            maxLength={160}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("h-status")}>
            Status
          </label>
          <select
            id={fieldId("h-status")}
            name="status"
            defaultValue={entry?.status ?? "pending"}
            className={styles.input}
          >
            <option value="pending">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="transferred">Transferred</option>
            <option value="not_applicable">Not applicable</option>
          </select>
        </div>
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("h-instructions")}>
            Instructions
          </label>
          <textarea
            id={fieldId("h-instructions")}
            name="instructions"
            defaultValue={entry?.instructions ?? ""}
            className={styles.textarea}
            rows={2}
            maxLength={4000}
          />
        </div>
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("h-cred")}>
            Credential reference
          </label>
          <input
            id={fieldId("h-cred")}
            name="credentialRef"
            defaultValue={entry?.credentialRef ?? ""}
            className={styles.input}
            maxLength={200}
            placeholder="1password://engineering/repo"
          />
        </div>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Order</span>
          <input
            className={styles.input}
            name="position"
            type="number"
            defaultValue={entry?.position ?? nextPosition}
          />
        </label>
      </ActionForm>
    );
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Add a handover item</h2>
          <p className={styles.sectionNote}>
            Clients can see these fields. Include only a vault reference, never a password or key.
          </p>
        </div>
        {editor()}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Handover</h2>
          <p className={styles.sectionNote}>
            {project.handover.filter((item) => item.status === "transferred").length} of{" "}
            {project.handover.filter((item) => item.status !== "not_applicable").length} applicable items
            transferred
          </p>
        </div>
        {entries.length ? (
          entries.map((entry) => (
            <details className={panel.row} key={entry.id}>
              <summary>
                <span className={panel.title}>{entry.label}</span>
                <span className={panel.meta}>
                  {[STATUS_LABEL[entry.status], entry.ownerParty, displayDate(entry.updatedAt)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span className={panel.edit}>Edit</span>
              </summary>
              {editor(entry)}
            </details>
          ))
        ) : (
          <p className={styles.sectionNote}>No handover items yet.</p>
        )}
      </section>
    </>
  );
}
