import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { SyncControls } from "@/components/admin/SyncControls";
import { displayDate, plural } from "@/lib/admin/format";
import { syncOverview } from "@/lib/workspace/sync";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminSync() {
  let overview: Awaited<ReturnType<typeof syncOverview>> | null = null;
  let failure: string | null = null;

  try {
    overview = await syncOverview(40);
  } catch (error) {
    failure = error instanceof Error ? error.message : "unknown error";
  }

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Synchronization"
        lede="The Kept projection queue. A queued or failed row means a client's delivery status has not been confirmed, and the last verified information is kept rather than replaced."
        actions={overview ? <SyncControls /> : null}
      />

      {overview === null ? (
        <div className={styles.empty} role="status">
          <p className={styles.emptyTitle}>Synchronization is not available on this deployment</p>
          <p className={styles.emptyBody}>
            The projection tables are not present in this database, so nothing here is a real count.
            That is not the same as zero queued or zero failed.
          </p>
          <p className={styles.sectionNote} style={{ marginTop: 8 }}>
            Reason: {failure ?? "unknown"}
          </p>
        </div>
      ) : (
        <>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Queued</span>
              <span className={styles.statValue}>{overview.queued}</span>
              <span className={styles.statNote}>Waiting to be reconciled</span>
            </div>
            <div className={`${styles.stat} ${overview.failed > 0 ? styles.statHot : ""}`}>
              <span className={styles.statLabel}>Failed</span>
              <span className={styles.statValue}>{overview.failed}</span>
              <span className={styles.statNote}>
                {overview.failed === 0 ? "Nothing needs attention" : "Retry or inspect the reason"}
              </span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Recent failures</span>
              <span className={styles.statValue}>{overview.recent.length}</span>
              <span className={styles.statNote}>Rows shown below</span>
            </div>
          </div>

          <section className={styles.section} aria-labelledby="reconciliations">
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle} id="reconciliations">
                Recent reconciliations
              </h2>
              <span className={styles.sectionNote}>
                {overview.recent.length === 0
                  ? "Nothing has failed"
                  : plural(overview.recent.length, "row") + " shown"}
              </span>
            </div>
            <div className={styles.tableWrap}>
              {overview.recent.length === 0 ? (
                <div className={styles.empty}>
                  <p className={styles.emptyTitle}>No failed reconciliations</p>
                  <p className={styles.emptyBody}>
                    Every queued projection has been confirmed against Kept.
                  </p>
                </div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Attempts</th>
                      <th>Reason</th>
                      <th>Next attempt</th>
                      <th aria-label="Open" />
                    </tr>
                  </thead>
                  <tbody>
                    {overview.recent.map((row) => (
                      <tr key={row.submissionId}>
                        <td className={styles.cellMono}>{row.reference}</td>
                        <td className={styles.cellMono}>{row.attempts}</td>
                        <td>
                          {row.reason ? (
                            <span className={`${styles.badge} ${styles.badgeHot}`}>{row.reason}</span>
                          ) : (
                            <span className={styles.cellMute}>no reason recorded</span>
                          )}
                        </td>
                        <td className={styles.cellMono}>{displayDate(row.nextAttemptAt)}</td>
                        <td className={styles.cellActions}>
                          <a
                            href={`/admin/pipeline?lead=${row.submissionId}`}
                            className={styles.link}
                          >
                            Open lead
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </>
      )}
    </>
  );
}
