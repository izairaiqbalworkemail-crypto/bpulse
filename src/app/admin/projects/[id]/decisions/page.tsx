import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { saveDecision } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectDecisions({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function submit(formData: FormData) {
    "use server";
    return saveDecision({
      engagementId: id,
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

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Record a decision</h2>
          <p className={styles.sectionNote}>
            A decision is published only when you tick publish. A draft stays
            internal.
          </p>
        </div>
        <ActionForm action={submit} submitLabel="Save decision">
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="dec-decision">Decision</label>
            <input id="dec-decision" name="decision" className={styles.input} required maxLength={240} placeholder="Use a hosted payment page" />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="dec-problem">The problem</label>
            <textarea id="dec-problem" name="problem" className={styles.textarea} rows={2} maxLength={2000} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="dec-alt">Alternatives considered</label>
            <textarea id="dec-alt" name="alternatives" className={styles.textarea} rows={2} maxLength={2000} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="dec-why">Why this was chosen</label>
            <textarea id="dec-why" name="rationale" className={styles.textarea} rows={2} maxLength={2000} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="dec-impact">What it affects</label>
            <textarea id="dec-impact" name="impact" className={styles.textarea} rows={2} maxLength={1000} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="dec-trade">Trade-offs</label>
            <textarea id="dec-trade" name="tradeoffs" className={styles.textarea} rows={2} maxLength={1000} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="dec-owner">Owner</label>
            <input id="dec-owner" name="ownerName" className={styles.input} maxLength={120} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="dec-date">Decided on</label>
            <input id="dec-date" name="decidedAt" type="date" className={styles.input} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="dec-publish">Publish to the client</label>
            <select id="dec-publish" name="publish" className={styles.input} defaultValue="off">
              <option value="off">Keep as draft</option>
              <option value="on">Publish</option>
            </select>
          </div>
        </ActionForm>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Decisions</h2>
          <p className={styles.sectionNote}>
            {project.decisions.filter((record) => record.status === "published").length} published
          </p>
        </div>
        {project.decisions.length ? (
          <div className={styles.stack}>
            {project.decisions.map((record) => (
              <div key={record.id} className={styles.detail}>
                <div className={styles.detailHead}>
                  <div>
                    <p className={styles.detailTitle}>{record.decision}</p>
                    <p className={styles.detailMeta}>
                      <span className={record.status === "published" ? styles.badgeGood : styles.badge}>
                        {record.status}
                      </span>
                      {record.decidedAt ? ` · ${displayDate(record.decidedAt)}` : ""}
                      {record.ownerName ? ` · ${record.ownerName}` : ""}
                    </p>
                  </div>
                </div>
                <div className={styles.detailBody}>
                  {record.rationale ? <p className={styles.sectionNote}>{record.rationale}</p> : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className={styles.sectionNote}>No decisions recorded yet.</p>
        )}
      </section>
    </>
  );
}
