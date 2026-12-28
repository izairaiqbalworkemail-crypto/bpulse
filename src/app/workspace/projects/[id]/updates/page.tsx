import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";

import { Icon } from "@/components/workspace/Icon";
import { SectionRule } from "@/components/workspace/Workroom";
import { currentClient } from "@/lib/workspace/security";
import { formatDay } from "@/lib/workspace/format";
import { getProjectUpdates } from "@/lib/platform/queries";
import { getDb } from "@/lib/db";
import { engagementRequests, submissions } from "@/lib/db/schema";
import Access from "../../../Access";
import styles from "../../../workspace.module.css";

export const dynamic = "force-dynamic";

export default async function UpdatesPage({ params }: { params: Promise<{ id: string }> }) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectUpdates(client.id, id);
  if (!data) notFound();

  const { engagement, updates } = data;

  // The requests that opened this project, so a question is asked in the
  // existing conversation rather than a new message store.
  const requestRows = await getDb()
    .select({ submissionId: engagementRequests.submissionId, type: submissions.type, createdAt: submissions.createdAt })
    .from(engagementRequests)
    .innerJoin(submissions, eq(submissions.id, engagementRequests.submissionId))
    .where(eq(engagementRequests.engagementId, engagement.id));

  return (
    <div>
      <SectionRule title="Updates" />
      {updates.length ? (
        updates.map((update) => (
          <article key={update.id} className={styles.entry}>
            <p className={styles.entryDate}>{update.publishedAt ? formatDay(update.publishedAt) : ""}</p>
            <div className={styles.entryBody}>
              <h2 className={styles.entryTitle}>{update.title}</h2>
              <p className={styles.entryText}>{update.changed}</p>
              {update.whyItMatters ? (
                <p className={styles.entryText}>
                  <strong>Why it matters.</strong> {update.whyItMatters}
                </p>
              ) : null}
              {update.clientCanTest ? (
                <p className={styles.entryText}>
                  <strong>What you can test.</strong> {update.clientCanTest}
                </p>
              ) : null}
              {update.nextStep ? (
                <p className={styles.entryText}>
                  <strong>Next.</strong> {update.nextStep}
                </p>
              ) : null}
              {update.technicalNote || update.evidenceUrl ? (
                <details className={styles.entryTech}>
                  <summary>Technical detail</summary>
                  {update.technicalNote ? <p>{update.technicalNote}</p> : null}
                  {update.evidenceUrl ? (
                    <p>
                      <a href={update.evidenceUrl} target="_blank" rel="noreferrer noopener">
                        Open the demonstration
                        <Icon name="external" />
                      </a>
                    </p>
                  ) : null}
                </details>
              ) : null}
              <p className={styles.entryByline}>
                {update.engineerName ?? "The studio"}
                {update.status === "corrected" ? " · corrected" : ""}
              </p>
            </div>
          </article>
        ))
      ) : (
        <p className={styles.entryText} style={{ padding: "22px 0" }}>
          No updates have been published yet. When the studio publishes one, it
          appears here with what changed and what you can test.
        </p>
      )}

      {requestRows.length ? (
        <div style={{ marginTop: 40 }}>
          <SectionRule title="Ask about this project" />
          <p className={styles.entryText} style={{ padding: "14px 0 4px" }}>
            Questions are answered in the conversation for the request that opened
            this project.
          </p>
          {requestRows.map((row) => (
            <article key={row.submissionId} className={styles.entry}>
              <p className={styles.entryDate}>{formatDay(row.createdAt)}</p>
              <div className={styles.entryBody}>
                <h2 className={styles.entryTitle}>
                  <Link href={`/workspace/requests/${row.submissionId}`}>
                    {row.type.replace(/[-_]/g, " ")} request
                  </Link>
                </h2>
                <p className={styles.entryByline}>Open the conversation</p>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
