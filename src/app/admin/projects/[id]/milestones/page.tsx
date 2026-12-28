import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/ActionForm";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { saveMilestone } from "@/lib/platform/admin-actions";
import { calendarDay, milestoneSummary } from "@/lib/platform/milestone-summary";
import type { Milestone } from "@/lib/db/schema";
import styles from "../../../admin.module.css";
import panel from "@/components/admin/ProjectAuthoring.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectMilestones({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function submit(
    milestoneId: string | undefined,
    expectedRevision: string | undefined,
    form: FormData
  ) {
    "use server";
    const read = (key: string) => String(form.get(key) ?? "").trim();
    return saveMilestone({
      engagementId: id,
      id: milestoneId,
      expectedRevision,
      title: read("title"),
      detail: read("detail"),
      status: read("status"),
      targetAt: read("targetAt"),
      ownerName: read("ownerName"),
      dependency: read("dependency"),
      isEstimate: read("isEstimate") === "on",
      position: Number(read("position")),
      revisionReason: read("revisionReason"),
      delayReason: read("delayReason"),
      recoveryPlan: read("recoveryPlan"),
      clientAction: read("clientAction"),
    });
  }

  const { milestones, engagement, engineers } = project;
  function editor(item?: Milestone) {
    const key = item ? `m-${item.id}` : "m";
    return (
      <ActionForm
        action={submit.bind(null, item?.id, item?.updatedAt.toISOString())}
        submitLabel={item ? "Save milestone" : "Add milestone"}
        resetOnSuccess={!item}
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
            defaultValue={item?.title}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Status</span>
          <select
            id={key + "-status"}
            name="status"
            className={styles.input}
            defaultValue={item?.status ?? "planned"}
          >
            <option value="planned">Planned</option>
            <option value="active">In progress</option>
            <option value="awaiting_review">Awaiting client review</option>
            <option value="completed">Completed</option>
            <option value="blocked">Blocked</option>
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Target date · {engagement.timeZone}</span>
          <input
            id={key + "-target"}
            name="targetAt"
            type="date"
            className={styles.input}
            defaultValue={calendarDay(item?.targetAt)}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Date type</span>
          <select
            id={key + "-estimate"}
            name="isEstimate"
            className={styles.input}
            defaultValue={item?.isEstimate ? "on" : "off"}
          >
            <option value="off">Committed</option>
            <option value="on">Estimated</option>
          </select>
        </label>
        {item?.targetAt && (
          <label className={`${styles.field} ${styles.formGridFull}`}>
            <span className={styles.fieldLabel}>
              Why the date changed · required if moving or removing the date
            </span>
            <input name="revisionReason" className={styles.input} maxLength={600} />
          </label>
        )}
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Owner</span>
          <input
            id={key + "-owner"}
            name="ownerName"
            className={styles.input}
            maxLength={120}
            list="assigned-engineers"
            defaultValue={item?.ownerName ?? ""}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Order</span>
          <input
            id={key + "-position"}
            name="position"
            type="number"
            className={styles.input}
            defaultValue={item?.position ?? milestones.length}
          />
        </label>
        <label className={`${styles.field} ${styles.formGridFull}`}>
          <span className={styles.fieldLabel}>What this covers</span>
          <textarea
            id={key + "-detail"}
            name="detail"
            className={styles.textarea}
            rows={2}
            maxLength={2000}
            defaultValue={item?.detail ?? ""}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Dependency</span>
          <input
            id={key + "-dependency"}
            name="dependency"
            className={styles.input}
            maxLength={400}
            defaultValue={item?.dependency ?? ""}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>What the client needs to do</span>
          <input
            name="clientAction"
            className={styles.input}
            maxLength={600}
            defaultValue={item?.clientAction ?? ""}
          />
        </label>
        <details className={styles.formGridFull} open={!!(item?.delayReason || item?.recoveryPlan)}>
          <summary>Delay and recovery · visible to the client</summary>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>What caused the delay?</span>
            <textarea name="delayReason" rows={2} className={styles.textarea} maxLength={600} defaultValue={item?.delayReason ?? ""} />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Recovery plan</span>
            <textarea name="recoveryPlan" rows={2} className={styles.textarea} maxLength={1000} defaultValue={item?.recoveryPlan ?? ""} />
          </label>
          <p className={styles.sectionNote}>Use Target date above when you have a revised date.</p>
        </details>
      </ActionForm>
    );
  }

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>Milestones</h2>
        <p className={styles.sectionNote}>
          {milestones.filter((milestone) => milestone.status === "completed").length} of {milestones.length}{" "}
          complete
        </p>
      </div>
      <datalist id="assigned-engineers">
        {engineers.map((member) => (
          <option key={member.name} value={member.name} />
        ))}
      </datalist>
      <p className={styles.sectionNote}>
        Saved changes appear on the client roadmap. Explain date changes so clients know what to expect.
      </p>
      <details className={panel.tools} open={!milestones.length}>
        <summary>Add a milestone</summary>
        {editor()}
      </details>
      {milestones.map((item) => {
        const summary = milestoneSummary(item, engagement.timeZone);
        return (
          <details key={item.id} className={panel.row}>
            <summary>
              <span className={panel.title}>{item.title}</span>
              <span className={panel.meta}>
                {summary.label}
                {summary.date && ` · ${summary.date}`}
                {item.ownerName && ` · ${item.ownerName}`}
              </span>
              <span className={panel.edit}>Edit</span>
            </summary>
            {item.revisionReason && (
              <p className={styles.sectionNote}>Last revision · {item.revisionReason}</p>
            )}
            {editor(item)}
          </details>
        );
      })}
    </section>
  );
}
