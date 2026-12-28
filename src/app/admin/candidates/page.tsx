import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { displayDate, plural } from "@/lib/admin/format";
import { listCandidateBoard } from "@/lib/admin/submissions";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminCandidates() {
  const candidates = await listCandidateBoard();
  const sorted = [...candidates].sort((left, right) => {
    if (left.gate !== right.gate) return left.gate - right.gate;
    return right.daysInGate - left.daysInGate;
  });
  const flagged = sorted.filter((row) => row.flagged).length;

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Candidates"
        lede="The hiring gate board. A candidate sitting in one gate past the flag threshold is the only thing on this page that needs a decision."
        actions={
          <span className={styles.sectionNote}>
            {plural(sorted.length, "candidate")} · {flagged} past the threshold
          </span>
        }
      />

      <div className={styles.tableWrap}>
        {sorted.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No applications yet</p>
            <p className={styles.emptyBody}>
              An application appears here once it is submitted through the careers flow.
            </p>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Gate</th>
                <th>Days in gate</th>
                <th>Updated</th>
                <th aria-label="Diagnostic" />
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr key={row.id}>
                  <td data-field="Name" className={styles.cellStrong}>{row.name}</td>
                  <td data-field="Role">{row.role}</td>
                  <td data-field="Gate" className={styles.cellMono}>{row.gateName}</td>
                  <td data-field="Days in gate" className={styles.cellMono}>
                    {row.flagged ? (
                      <span className={`${styles.badge} ${styles.badgeHot}`}>{row.daysInGate} days</span>
                    ) : (
                      row.daysInGate
                    )}
                  </td>
                  <td data-field="Updated" className={styles.cellMono}>{displayDate(row.updatedAt)}</td>
                  <td data-field="Action" className={styles.cellActions}>
                    {row.diagnosticToken ? (
                      <Link
                        href={`/studio/careers?token=${row.diagnosticToken}`}
                        className={styles.link}
                      >
                        Open
                      </Link>
                    ) : (
                      <span className={styles.cellMute}>-</span>
                    )}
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
