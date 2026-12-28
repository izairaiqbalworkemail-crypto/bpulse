import { notFound } from "next/navigation";

import { SectionRule } from "@/components/workspace/Workroom";
import { currentClient } from "@/lib/workspace/security";
import { formatDay } from "@/lib/workspace/format";
import { getProjectDecisions } from "@/lib/platform/queries";
import Access from "../../../Access";
import styles from "../../../workspace.module.css";

export const dynamic = "force-dynamic";

export default async function DecisionsPage({ params }: { params: Promise<{ id: string }> }) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectDecisions(client.id, id);
  if (!data) notFound();

  const { decisions } = data;

  return (
    <div>
      <SectionRule title="Decisions" />
      <p className={styles.entryText} style={{ padding: "14px 0 10px" }}>
        Why the project is built the way it is, and what was traded away.
      </p>

      {decisions.length ? (
        decisions.map((record) => (
          <article key={record.id} className={styles.entry}>
            <p className={styles.entryDate}>{record.decidedAt ? formatDay(record.decidedAt) : ""}</p>
            <div className={styles.entryBody}>
              <h2 className={styles.entryTitle}>{record.decision}</h2>
              {record.problem ? (
                <p className={styles.entryText}>
                  <strong>The problem.</strong> {record.problem}
                </p>
              ) : null}
              {record.alternatives ? (
                <p className={styles.entryText}>
                  <strong>Alternatives considered.</strong> {record.alternatives}
                </p>
              ) : null}
              {record.rationale ? (
                <p className={styles.entryText}>
                  <strong>Why this was chosen.</strong> {record.rationale}
                </p>
              ) : null}
              {record.tradeoffs ? (
                <p className={styles.entryText}>
                  <strong>Trade-offs.</strong> {record.tradeoffs}
                </p>
              ) : null}
              {record.impact ? (
                <p className={styles.entryText}>
                  <strong>What it affects.</strong> {record.impact}
                </p>
              ) : null}
              <p className={styles.entryByline}>{record.ownerName ?? "The studio"}</p>
            </div>
          </article>
        ))
      ) : (
        <p className={styles.entryText} style={{ padding: "18px 0" }}>
          No decisions have been published yet. When a decision is worth
          remembering, the studio records it here with the alternatives that were
          considered.
        </p>
      )}
    </div>
  );
}
