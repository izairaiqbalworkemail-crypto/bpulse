import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { saveDecision } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";
import panel from "@/components/admin/ProjectAuthoring.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectDecisions({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function submit(
    recordId: string | undefined,
    expectedRevision: string | undefined,
    formData: FormData
  ) {
    "use server";
    return saveDecision({
      engagementId: id,
      id: recordId,
      expectedRevision,
      decision: String(formData.get("decision") ?? ""),
      problem: String(formData.get("problem") ?? ""),
      alternatives: String(formData.get("alternatives") ?? ""),
      rationale: String(formData.get("rationale") ?? ""),
      impact: String(formData.get("impact") ?? ""),
      tradeoffs: String(formData.get("tradeoffs") ?? ""),
      ownerName: String(formData.get("ownerName") ?? ""),
      decidedAt: String(formData.get("decidedAt") ?? ""),
      publish: formData.get("publish") === "on",
    });
  }

  const entries = project.decisions;
  function editor(entry?: (typeof entries)[number]) {
    const fieldId = (key: string) => (entry ? key + "-" + entry.id : key);
    return (
      <ActionForm
        action={submit.bind(null, entry?.id, entry?.updatedAt.toISOString())}
        className={panel.editor}
        resetOnSuccess={!entry}
        submitLabel={entry ? "Save changes" : "Save decision"}
      >
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("dec-decision")}>
            Decision
          </label>
          <input
            id={fieldId("dec-decision")}
            name="decision"
            defaultValue={entry?.decision ?? ""}
            className={styles.input}
            required
            maxLength={240}
            placeholder="Use a hosted payment page"
          />
        </div>
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("dec-problem")}>
            The problem
          </label>
          <textarea
            id={fieldId("dec-problem")}
            name="problem"
            defaultValue={entry?.problem ?? ""}
            className={styles.textarea}
            rows={2}
            maxLength={2000}
          />
        </div>
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("dec-alt")}>
            Alternatives considered
          </label>
          <textarea
            id={fieldId("dec-alt")}
            name="alternatives"
            defaultValue={entry?.alternatives ?? ""}
            className={styles.textarea}
            rows={2}
            maxLength={2000}
          />
        </div>
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("dec-why")}>
            Why this was chosen
          </label>
          <textarea
            id={fieldId("dec-why")}
            name="rationale"
            defaultValue={entry?.rationale ?? ""}
            className={styles.textarea}
            rows={2}
            maxLength={2000}
          />
        </div>
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("dec-impact")}>
            What it affects
          </label>
          <textarea
            id={fieldId("dec-impact")}
            name="impact"
            defaultValue={entry?.impact ?? ""}
            className={styles.textarea}
            rows={2}
            maxLength={1000}
          />
        </div>
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("dec-trade")}>
            Trade-offs
          </label>
          <textarea
            id={fieldId("dec-trade")}
            name="tradeoffs"
            defaultValue={entry?.tradeoffs ?? ""}
            className={styles.textarea}
            rows={2}
            maxLength={1000}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("dec-owner")}>
            Owner
          </label>
          <input
            id={fieldId("dec-owner")}
            name="ownerName"
            defaultValue={entry?.ownerName ?? ""}
            className={styles.input}
            maxLength={120}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("dec-date")}>
            Decided on
          </label>
          <input
            id={fieldId("dec-date")}
            name="decidedAt"
            defaultValue={entry?.decidedAt?.toISOString().slice(0, 10)}
            type="date"
            className={styles.input}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("dec-publish")}>
            Publish to the client
          </label>
          <select
            id={fieldId("dec-publish")}
            name="publish"
            defaultValue={entry?.status === "published" ? "on" : "off"}
            className={styles.input}
          >
            <option value="off">Keep as draft</option>
            <option value="on">Publish</option>
          </select>
        </div>
      </ActionForm>
    );
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Record a decision</h2>
          <p className={styles.sectionNote}>
            Choose Publish to share a decision with the client. Keep as draft removes a shared decision from
            the workspace.
          </p>
        </div>
        {editor()}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Decisions</h2>
          <p className={styles.sectionNote}>
            {project.decisions.filter((record) => record.status === "published").length} published
          </p>
        </div>
        {entries.length ? (
          entries.map((entry) => (
            <details className={panel.row} key={entry.id}>
              <summary>
                <span className={panel.title}>{entry.decision}</span>
                <span className={panel.meta}>
                  {[
                    entry.status === "published" ? "Published" : "Draft",
                    entry.ownerName,
                    displayDate(entry.updatedAt),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span className={panel.edit}>Edit</span>
              </summary>
              {editor(entry)}
            </details>
          ))
        ) : (
          <p className={styles.sectionNote}>No decisions yet.</p>
        )}
      </section>
    </>
  );
}
