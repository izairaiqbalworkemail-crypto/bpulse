import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { getPipeline, type PipelineStage, type StageState } from "@/lib/admin/lead";
import { displayDate, plural } from "@/lib/admin/format";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

const stateLabel: Record<StageState, string> = {
  measured: "counted from the database",
  untracked: "not written to this database",
  unavailable: "the database did not answer",
};

/** A value cell that never turns an unknown into a zero. */
function Value({ stage }: Readonly<{ stage: PipelineStage }>) {
  if (stage.state === "untracked") {
    return (
      <span className={styles.cellMute} title={stateLabel.untracked}>
        Not tracked
      </span>
    );
  }
  if (stage.state === "unavailable") {
    return (
      <span style={{ color: "var(--bp-coral)" }} title={stateLabel.unavailable}>
        Unavailable
      </span>
    );
  }
  return (
    <span className={stage.count === 0 ? styles.cellMute : styles.cellStrong}>
      {stage.count ?? 0}
      {stage.count === 0 ? <span className={styles.cellMute}> · none</span> : null}
    </span>
  );
}

export default async function AdminAnalytics() {
  const [thirty, ninety] = await Promise.all([getPipeline(30), getPipeline(90)]);
  const untracked = thirty.stages.filter((stage) => stage.state === "untracked").length;
  const unavailable = thirty.stages.filter((stage) => stage.state === "unavailable").length;

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Analytics"
        lede="The commercial funnel, counted from the database over two windows. A stage that cannot be counted is named, never rounded to zero."
        actions={
          <span className={styles.sectionNote}>
            30 days from {displayDate(thirty.since)} · 90 days from {displayDate(ninety.since)}
          </span>
        }
      />

      <div className={styles.filters} style={{ display: "block" }}>
        <p className={styles.sectionNote} style={{ margin: 0 }}>
          <strong style={{ color: "var(--ink)" }}>How to read this.</strong>{" "}
          {untracked > 0
            ? `${plural(untracked, "stage")} ${untracked === 1 ? "is" : "are"} untracked: they are analytics events and never reach this database.`
            : "Every stage is counted from the database."}{" "}
          {unavailable > 0
            ? `${plural(unavailable, "stage")} could not be counted because the database did not answer. That is not zero.`
            : "Nothing was unavailable."}
        </p>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Stage</th>
              <th>30 days</th>
              <th>90 days</th>
              <th>What it counts</th>
            </tr>
          </thead>
          <tbody>
            {thirty.stages.map((stage, index) => {
              const later = ninety.stages[index];
              return (
                <tr key={stage.id}>
                  <td data-field="Stage" className={styles.cellStrong}>{stage.label}</td>
                  <td data-field="30 days" className={styles.cellMono}>
                    <Value stage={stage} />
                  </td>
                  <td data-field="90 days" className={styles.cellMono}>
                    {later ? <Value stage={later} /> : "—"}
                  </td>
                  <td data-field="What it counts" className={styles.cellMute}>{stage.note}</td>
                </tr>
              );
            })}
            <tr>
              <td data-field="Stage" className={styles.cellStrong}>Revenue, won</td>
              <td data-field="30 days" className={styles.cellMono}>
                {thirty.revenueUsd === null ? (
                  <span style={{ color: "var(--bp-coral)" }}>Unavailable</span>
                ) : thirty.revenueUsd === 0 ? (
                  <span className={styles.cellMute}>$0 · none</span>
                ) : (
                  <span className={styles.cellStrong}>
                    ${thirty.revenueUsd.toLocaleString("en-US")}
                  </span>
                )}
              </td>
              <td data-field="90 days" className={styles.cellMono}>
                {ninety.revenueUsd === null ? (
                  <span style={{ color: "var(--bp-coral)" }}>Unavailable</span>
                ) : ninety.revenueUsd === 0 ? (
                  <span className={styles.cellMute}>$0 · none</span>
                ) : (
                  <span className={styles.cellStrong}>
                    ${ninety.revenueUsd.toLocaleString("en-US")}
                  </span>
                )}
              </td>
              <td data-field="What it counts" className={styles.cellMute}>
                Sum of the commercial value on won enquiries in the window.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className={styles.sectionNote} style={{ marginTop: 14 }}>
        The three untracked stages are measured in the analytics dashboard, not here. This page
        reports only what the intake and the lead record actually store.
      </p>
    </>
  );
}
