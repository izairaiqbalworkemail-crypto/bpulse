import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { displayDate, plural } from "@/lib/admin/format";
import { listReports } from "@/lib/admin/submissions";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminReports() {
  const reports = await listReports(220);
  const opened = reports.filter((row) => row.openCount > 0).length;

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Reports"
        lede="Every report sent, with its delivery state and whether it has been opened. A report that was never opened is a delivery problem, not an interest problem."
        actions={<span className={styles.sectionNote}>{plural(opened, "report")} opened</span>}
      />

      <div className={styles.tableWrap}>
        {reports.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No reports sent yet</p>
            <p className={styles.emptyBody}>
              A report appears here the moment one is prepared and sent.
            </p>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Company</th>
                <th>Report</th>
                <th>Sent</th>
                <th>Opens</th>
                <th>Last opened</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((row) => (
                <tr key={row.slug}>
                  <td data-field="Company" className={styles.cellStrong}>{row.company}</td>
                  <td data-field="Report" className={styles.cellMono}>
                    <a
                      href={`https://report.bpulse.dev/${row.slug}`}
                      className={styles.link}
                      rel="noreferrer"
                    >
                      {row.slug}
                    </a>
                  </td>
                  <td data-field="Sent" className={styles.cellMono}>{displayDate(row.sentAt)}</td>
                  <td data-field="Opens" className={styles.cellMono}>{row.openCount}</td>
                  <td data-field="Last opened" className={styles.cellMono}>{displayDate(row.lastOpenedAt)}</td>
                  <td data-field="Status">
                    <span
                      className={`${styles.badge} ${
                        row.status === "sent" ? styles.badgeGood : styles.badgeQuiet
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
