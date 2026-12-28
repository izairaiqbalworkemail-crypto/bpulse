import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { displayDate } from "@/lib/admin/format";
import { listDeliverableQueue } from "@/lib/platform/admin-queries";

import styles from "../admin.module.css";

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

export default async function DeliverablesQueue() {
  const rows = await listDeliverableQueue();
  const attention = rows.filter(
    (row) => row.status === "ready" || row.status === "changes_requested",
  );

  return (
    <>
      <AdminPageHead
        eyebrow="Delivery"
        title="Deliverables"
        lede="What has been submitted for client review, what the client approved, and what came back with requested changes."
      />

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>With the client</h2>
          <p className={styles.sectionNote}>{attention.length} waiting on a decision</p>
        </div>
        {attention.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Deliverable</th>
                  <th scope="col">Project</th>
                  <th scope="col">Version</th>
                  <th scope="col">State</th>
                  <th scope="col">Submitted</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {attention.map((row) => (
                  <tr key={row.id}>
                    <td data-field="Deliverable" className={styles.cellStrong}>{row.title}</td>
                    <td data-field="Project">{row.engagementName}</td>
                    <td data-field="Version">{row.current?.version ?? "—"}</td>
                    <td data-field="State">
                      <span className={row.status === "changes_requested" ? styles.badgeHot : styles.badge}>
                        {STATUS_LABEL[row.status] ?? row.status}
                      </span>
                    </td>
                    <td data-field="Submitted" className={styles.cellMute}>
                      {row.current?.submittedAt ? displayDate(row.current.submittedAt) : "—"}
                    </td>
                    <td data-field="Action" className={styles.cellActions}>
                      <Link className={styles.link} href={`/admin/projects/${row.engagementId}/deliverables`}>
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Nothing waiting</p>
            <p className={styles.emptyBody}>No deliverable is waiting on the client.</p>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>All deliverables</h2>
          <p className={styles.sectionNote}>{rows.length} total</p>
        </div>
        {rows.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Deliverable</th>
                  <th scope="col">Project</th>
                  <th scope="col">Version</th>
                  <th scope="col">State</th>
                  <th scope="col">Updated</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td data-field="Deliverable" className={styles.cellStrong}>{row.title}</td>
                    <td data-field="Project">{row.engagementName}</td>
                    <td data-field="Version">{row.current?.version ?? "—"}</td>
                    <td data-field="State">{STATUS_LABEL[row.status] ?? row.status}</td>
                    <td data-field="Updated" className={styles.cellMute}>{displayDate(row.updatedAt)}</td>
                    <td data-field="Action" className={styles.cellActions}>
                      <Link className={styles.link} href={`/admin/projects/${row.engagementId}/deliverables`}>
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.sectionNote}>No deliverables yet.</p>
        )}
      </section>
    </>
  );
}
