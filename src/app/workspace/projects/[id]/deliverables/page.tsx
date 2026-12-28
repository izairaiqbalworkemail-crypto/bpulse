import { notFound } from "next/navigation";

import { DeliveryDecision } from "@/components/workspace/DeliveryDecision";
import { Icon } from "@/components/workspace/Icon";
import { SectionRule } from "@/components/workspace/Workroom";
import { currentClient } from "@/lib/workspace/security";
import { formatDay } from "@/lib/workspace/format";
import { getProjectDeliverables } from "@/lib/platform/queries";
import Access from "../../../Access";
import styles from "../../../workspace.module.css";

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

const STATUS_CLASS: Record<string, string> = {
  ready: "deliveryready",
  submitted: "deliverysubmitted",
  changes_requested: "deliverychangesRequested",
  approved: "deliveryapproved",
};

export default async function DeliverablesPage({ params }: { params: Promise<{ id: string }> }) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectDeliverables(client.id, id);
  if (!data) notFound();

  const { deliverables, versions, reviews } = data;

  return (
    <div>
      <SectionRule title="Deliverables" />
      <p className={styles.entryText} style={{ padding: "14px 0 10px" }}>
        Review what the studio submitted, approve the current version, or ask for
        changes. An approval applies to one exact version.
      </p>

      {deliverables.length ? (
        deliverables.map((deliverable) => {
          const own = versions.filter((version) => version.deliverableId === deliverable.id);
          const current = own[0] ?? null;
          const history = own.slice(1);
          const canDecide = current?.status === "submitted" || current?.status === "changes_requested";
          const ownReviews = current
            ? reviews.filter((review) => review.deliverableVersionId === current.id)
            : [];
          return (
            <section key={deliverable.id} className={styles.deliveryBlock}>
              <div className={styles.deliveryHead}>
                <h2 className={styles.deliveryTitle}>{deliverable.title}</h2>
                <span className={`${styles.deliveryStatus} ${styles[STATUS_CLASS[deliverable.status] ?? ""] ?? ""}`}>
                  {STATUS_LABEL[deliverable.status] ?? deliverable.status}
                </span>
              </div>
              {deliverable.summary ? <p className={styles.deliverySummary}>{deliverable.summary}</p> : null}

              {current ? (
                <>
                  <p className={styles.deliveryVersionMeta}>
                    Version {current.version}
                    {current.submittedAt ? ` · submitted ${formatDay(current.submittedAt)}` : ""}
                  </p>
                  {current.notes ? <p className={styles.deliveryNotes}>{current.notes}</p> : null}
                  {current.demoUrl ? (
                    <p style={{ marginTop: 8 }}>
                      <a className={styles.deliveryLink} href={current.demoUrl} target="_blank" rel="noreferrer noopener">
                        Open the demonstration
                        <Icon name="external" />
                      </a>
                    </p>
                  ) : null}
                  {ownReviews.length ? (
                    <p className={styles.deliveryReview}>
                      <strong>Your note.</strong>{" "}
                      {ownReviews[0]?.note ??
                        (ownReviews[0]?.decision === "approved" ? "Approved." : "Changes requested.")}
                    </p>
                  ) : null}
                  {canDecide || !ownReviews.length ? (
                    <DeliveryDecision versionId={current.id} status={current.status} canDecide={canDecide} />
                  ) : null}
                </>
              ) : (
                <p className={styles.deliverySummary} style={{ marginTop: 12 }}>
                  Nothing has been submitted for this delivery yet.
                </p>
              )}

              {history.length ? (
                <details className={styles.deliveryHistory}>
                  <summary>Previous versions ({history.length})</summary>
                  <ul>
                    {history.map((version) => (
                      <li key={version.id}>
                        Version {version.version} · {STATUS_LABEL[version.status] ?? version.status}
                        {version.reviewedAt ? ` · decided ${formatDay(version.reviewedAt)}` : ""}
                        {version.reviewNote ? ` — ${version.reviewNote}` : ""}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </section>
          );
        })
      ) : (
        <p className={styles.entryText} style={{ padding: "18px 0" }}>
          Nothing to review yet. When the studio submits a delivery, it appears
          here for you to approve or send back with changes.
        </p>
      )}
    </div>
  );
}
