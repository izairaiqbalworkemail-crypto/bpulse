import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm } from "@/components/admin/ActionForm";
import { JournalEntry } from "@/components/workspace/JournalEntry";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { publishUpdate, saveUpdate, withdrawUpdate } from "@/lib/platform/admin-actions";
import { deliveryImage } from "@/lib/platform/delivery-media";
import type { ProjectUpdate } from "@/lib/db/schema";
import styles from "../../../admin.module.css";
import panel from "@/components/admin/ProjectAuthoring.module.css";

export const dynamic = "force-dynamic";

const labels: Record<string, string> = {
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
  const { engagement, engineers, updates, milestones, documents } = project;
  const images = documents.filter(deliveryImage);

  async function submit(
    updateId: string | undefined,
    version: number | undefined,
    correction: boolean,
    form: FormData
  ) {
    "use server";
    const read = (key: string) => String(form.get(key) ?? "").trim();
    return saveUpdate({
      engagementId: id,
      id: updateId,
      expectedVersion: version,
      title: read("title"),
      changed: read("changed"),
      whyItMatters: read("whyItMatters"),
      clientCanTest: read("clientCanTest"),
      technicalNote: read("technicalNote"),
      evidenceUrl: read("evidenceUrl"),
      engineerName: read("engineerName"),
      nextStep: read("nextStep"),
      status: correction ? "corrected" : read("status"),
      milestoneId: read("milestoneId") || undefined,
      screenshotId: read("screenshotId") || undefined,
    });
  }

  function editor(update?: ProjectUpdate, correction = false) {
    const key = update ? `u-${update.id}` : "u";
    const byline = update ? update.engineerName : engineers.length === 1 ? engineers[0].name : "";
    return (
      <ActionForm
        action={submit.bind(null, update?.id, update?.version, correction)}
        submitLabel={correction ? "Publish correction" : update ? "Save changes" : "Save draft"}
        resetOnSuccess={!update}
        className={panel.editor}
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Title</span>
          <input
            id={key + "-title"}
            name="title"
            className={styles.input}
            required
            minLength={2}
            maxLength={160}
            defaultValue={update?.title}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Engineer</span>
          <select
            id={key + "-engineer"}
            name="engineerName"
            className={styles.input}
            defaultValue={byline ?? ""}
          >
            <option value="">The studio</option>
            {byline && !engineers.some((member) => member.name === byline) && <option>{byline}</option>}
            {engineers.map((member) => (
              <option key={member.name}>{member.name}</option>
            ))}
          </select>
        </label>
        <label className={`${styles.field} ${styles.formGridFull}`}>
          <span className={styles.fieldLabel}>What changed</span>
          <textarea
            id={key + "-changed"}
            name="changed"
            className={styles.textarea}
            rows={3}
            required
            minLength={2}
            maxLength={4000}
            defaultValue={update?.changed}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Why it matters</span>
          <textarea
            id={key + "-why"}
            name="whyItMatters"
            className={styles.textarea}
            rows={2}
            maxLength={1000}
            defaultValue={update?.whyItMatters ?? ""}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>What the client can test</span>
          <textarea
            id={key + "-test"}
            name="clientCanTest"
            className={styles.textarea}
            rows={2}
            maxLength={1000}
            defaultValue={update?.clientCanTest ?? ""}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Demonstration link</span>
          <input
            id={key + "-evidence"}
            name="evidenceUrl"
            type="url"
            className={styles.input}
            maxLength={400}
            defaultValue={update?.evidenceUrl ?? ""}
          />
        </label>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={key + "-image"}>
            Approved screenshot
          </label>
          <select
            name="screenshotId"
            id={key + "-image"}
            className={styles.input}
            defaultValue={update?.screenshotId ?? ""}
          >
            <option value="">No screenshot</option>
            {images.map((image) => (
              <option key={image.id} value={image.id}>
                {image.name} · v{image.version}
              </option>
            ))}
          </select>
          <Link className={styles.link} href={`/admin/projects/${id}/documents`} target="_blank">
            Manage screenshots in Documents ↗
          </Link>
        </div>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Milestone</span>
          <select name="milestoneId" className={styles.input} defaultValue={update?.milestoneId ?? ""}>
            <option value="">No milestone</option>
            {milestones.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        {milestones.filter(m=>m.status==="blocked"||m.delayReason).map(m=><div key={m.id}>
          <strong>{m.title}</strong> · {m.delayReason||"Blocked"} {m.recoveryPlan}
          <p>Link this milestone above. Confirm what is safe to share before publishing.</p>
        </div>)}
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Current blockers and next commitment</span>
          <input
            id={key + "-next"}
            name="nextStep" placeholder="What is blocked, who owns it and what happens next?"
            className={styles.input}
            maxLength={600}
            defaultValue={update?.nextStep ?? ""}
          />
        </label>
        <details className={`${styles.formGridFull} ${panel.tech}`} open={!!update?.technicalNote}>
          <summary>Optional technical details</summary>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              Visible to the client. Exclude internal notes, logs and credentials.
            </span>
            <textarea
              id={key + "-tech"}
              name="technicalNote"
              className={styles.textarea}
              rows={2}
              maxLength={4000}
              defaultValue={update?.technicalNote ?? ""}
            />
          </label>
        </details>
        {correction ? (
          <label className={panel.confirm}>
            <input type="checkbox" required /> I’ve reviewed this correction for clients.
          </label>
        ) : (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Internal status</span>
            <select
              id={key + "-status"}
              name="status"
              className={styles.input}
              defaultValue={update?.status ?? "draft"}
            >
              <option value="draft">Draft</option>
              <option value="review">Send for review</option>
            </select>
          </label>
        )}
      </ActionForm>
    );
  }

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>Project updates</h2>
        <p className={styles.sectionNote}>{updates.length} total</p>
      </div>
      <p className={styles.sectionNote}>
        Save a private draft, preview it below and publish when it’s ready.
      </p>
      <details className={panel.tools} open={!updates.length}>
        <summary>Write an update</summary>
        {editor()}
      </details>
      {updates.map((update) => {
        const published = update.status === "published" || update.status === "corrected";
        const withdrawn = update.status === "withdrawn";
        const version = { updateId: update.id, expectedVersion: update.version };
        const showImage = images.some((image) => image.id === update.screenshotId);
        return (
          <details key={update.id + "-" + update.version} className={panel.row}>
            <summary>
              <span className={panel.title}>{update.title}</span>
              <span className={panel.meta}>
                {labels[update.status]} · v{update.version} · {update.engineerName ?? "The studio"} ·{" "}
                {displayDate(update.publishedAt ?? update.createdAt)}
              </span>
              <span className={panel.edit}>{withdrawn ? "View record" : "Preview"}</span>
            </summary>
            {update.screenshotId && !showImage && (
              <p role="status" className={styles.sectionNote}>
                This screenshot is unavailable.
              </p>
            )}
            <JournalEntry
              preview
              update={showImage ? update : { ...update, screenshotId: null }}
              engineer={engineers.find((person) => person.name === update.engineerName)}
              milestone={milestones.find((item) => item.id === update.milestoneId)}
              timeZone={engagement.timeZone}
            />
            {!withdrawn && (
              <>
                <div className={panel.buttons}>
                  {!published && (
                    <ActionButton
                      action={publishUpdate.bind(null, version)}
                      label="Publish"
                      confirm="Publish this update to everyone on the project?"
                    />
                  )}
                  <ActionButton
                    action={withdrawUpdate.bind(null, { ...version, status: update.status })}
                    label="Withdraw"
                    tone="danger"
                    confirm="Withdraw this update? It cannot be published again."
                  />
                </div>
                <details className={panel.tools}>
                  <summary>{published ? "Correct this update" : "Edit draft"}</summary>
                  {editor(update, published)}
                </details>
              </>
            )}
          </details>
        );
      })}
    </section>
  );
}
