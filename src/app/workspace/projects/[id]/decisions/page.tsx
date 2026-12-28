import { ProjectCollection } from "@/components/workspace/ProjectCollection";
import { notFound } from "next/navigation";

import { currentClient } from "@/lib/workspace/security";
import { formatDay } from "@/lib/workspace/format";
import { getProjectDecisions } from "@/lib/platform/queries";
import Access from "../../../Access";
import styles from "../../../workspace.module.css";

export const dynamic = "force-dynamic";

export default async function DecisionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectDecisions(client.id, id);
  if (!data) notFound();

  const { decisions } = data;

  return (
    <div>
      <p className={styles.entryText} style={{ padding: "14px 0 10px" }}>
        See the reasoning and trade-offs behind each decision.
      </p>

      {decisions.length ? (
        <ProjectCollection
          kind="decisions"
          entries={decisions.map((record) => ({
            id: record.id,
            name: record.decision,
            category: record.ownerName || "The studio",
            keywords: [
              record.problem,
              record.rationale,
              record.impact,
              record.alternatives,
              record.tradeoffs,
            ].join(" "),
            content: (
              <article key={record.id} className={styles.entry}>
                <p className={styles.entryDate}>
                  {record.decidedAt ? formatDay(record.decidedAt) : ""}
                </p>
                <div className={styles.entryBody}>
                  <h2 className={styles.entryTitle}>{record.decision}</h2>
                  {record.problem ? (
                    <p className={styles.entryText}>
                      <strong>Problem</strong> {record.problem}
                    </p>
                  ) : null}
                  {record.alternatives ? (
                    <p className={styles.entryText}>
                      <strong>Alternatives</strong> {record.alternatives}
                    </p>
                  ) : null}
                  {record.rationale ? (
                    <p className={styles.entryText}>
                      <strong>Why we chose this</strong> {record.rationale}
                    </p>
                  ) : null}
                  {record.tradeoffs ? (
                    <p className={styles.entryText}>
                      <strong>Trade-offs</strong> {record.tradeoffs}
                    </p>
                  ) : null}
                  {record.impact ? (
                    <p className={styles.entryText}>
                      <strong>Impact</strong> {record.impact}
                    </p>
                  ) : null}
                  <p className={styles.entryByline}>
                    {record.ownerName ?? "The studio"}
                  </p>
                </div>
              </article>
            ),
          }))}
        />
      ) : (
        <p className={styles.entryText} style={{ padding: "18px 0" }}>
          No decisions have been published yet. When a decision is worth
          remembering, the studio records it here with the alternatives that
          were considered.
        </p>
      )}
    </div>
  );
}
