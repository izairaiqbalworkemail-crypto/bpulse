import { DeliveryImage } from "@/components/workspace/DeliveryImage";
import Image from "next/image";
import { notFound } from "next/navigation";

import { DeliveryDecision } from "@/components/workspace/DeliveryDecision";
import { Icon } from "@/components/workspace/Icon";
import { ProjectQuestion } from "@/components/workspace/ProjectQuestion";
import { currentClient } from "@/lib/workspace/security";
import { formatDay } from "@/lib/workspace/format";
import { getProjectDeliverables } from "@/lib/platform/queries";
import { deliveryLink } from "@/lib/platform/delivery-media";
import Access from "../../../Access";
import styles from "@/components/workspace/DeliveryReview.module.css";

export const dynamic = "force-dynamic";

type DeliveryData = NonNullable<
  Awaited<ReturnType<typeof getProjectDeliverables>>
>;
type Version = DeliveryData["versions"][number];

function Screenshot({
  id,
  title,
  gallery,
}: {
  id: string;
  title: string;
  gallery?: { src: string; title: string }[];
}) {
  const src = `/api/workspace/documents/${id}?preview=1`;
  return (
    <DeliveryImage
      className={styles.image}
      gallery={gallery}
      src={src}
      title={title}
    >
      <Image
        src={src}
        unoptimized
        width={960}
        height={640}
        alt={`Screenshot of ${title}`}
      />
      <span>
        View full size <Icon name="external" />
      </span>
    </DeliveryImage>
  );
}

function History({ versions, title }: { versions: Version[]; title: string }) {
  if (versions.length < 2) return null;
  return (
    <details className={styles.history}>
      <summary>Compare versions ({versions.length})</summary>
      <ol className={styles.comparison}>
        {versions.map((version, index) => (
          <li key={version.id}>
            <strong>
              Version {version.version} {index === 0 && "· Latest"}
            </strong>
            {version.submittedAt && (
              <p className={styles.hint}>{formatDay(version.submittedAt)}</p>
            )}
            {version.screenshotId && (
              <Screenshot
                id={version.screenshotId}
                title={`${title}, version ${version.version}`}
              />
            )}
            {version.notes && <p className={styles.prose}>{version.notes}</p>}
            {version.reviewGuide && (
              <p className={styles.hint}>
                Review focus · {version.reviewGuide}
              </p>
            )}
            <p className={styles.result}>
              {version.status === "approved"
                ? "Approved"
                : version.status === "changes_requested"
                  ? "Changes requested"
                  : index === 0
                    ? "Awaiting review"
                    : "Replaced before review"}
              {version.reviewedAt && ` · ${formatDay(version.reviewedAt)}`}
            </p>
            {version.reviewNote && (
              <blockquote className={styles.prose}>
                {version.reviewNote}
              </blockquote>
            )}
          </li>
        ))}
      </ol>
    </details>
  );
}

export default async function DeliverablesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectDeliverables(client.id, id);
  if (!data) notFound();

  const { deliverables, versions, engagement } = data;
  const visible = deliverables
    .filter(
      (entry) =>
        ["ready", "approved", "changes_requested"].includes(entry.status) &&
        versions.some(
          (v) => v.deliverableId === entry.id && v.status !== "withdrawn"
        )
    )
    .sort(
      (a, b) => Number(b.status === "ready") - Number(a.status === "ready")
    );

  return (
    <div className={styles.stack}>
      {!visible.length && (
        <p className={styles.hint}>
          Your first delivery will appear here when the team submits it for
          review.
        </p>
      )}
      {visible.map((delivery) => {
        const own = versions.filter(
          (v) => v.deliverableId === delivery.id && v.status !== "withdrawn"
        );
        const current = own[0];
        if (!current) return null;
        const open =
          current.status === "submitted" && delivery.status === "ready";
        const canDecide =
          open && ["owner", "member"].includes(engagement.participantRole);
        const approved = current.status === "approved";
        const demo = deliveryLink(current.demoUrl);
        const walkthrough = deliveryLink(current.walkthroughUrl);
        const title = `${delivery.title}, version ${current.version}`;
        return (
          <article
            id={`delivery-${delivery.id}`}
            key={delivery.id}
            className={styles.card}
          >
            <div
              className={
                current.screenshotId ? styles.withImage : styles.content
              }
            >
              <div className={styles.copy}>
                <div className={styles.meta}>
                  <span
                    className={
                      approved
                        ? styles.approved
                        : open
                          ? styles.ready
                          : styles.changes
                    }
                  >
                    {approved && <Icon name="check" />}
                    {open
                      ? "Ready for review"
                      : approved
                        ? "Approved"
                        : "Changes requested"}
                  </span>
                  Version {current.version}
                  {current.submittedAt &&
                    ` · ${formatDay(current.submittedAt)}`}
                </div>
                <h2 className={styles.heading}>{delivery.title}</h2>
                {delivery.summary && (
                  <p className={styles.prose}>{delivery.summary}</p>
                )}
                <div className={styles.notes}>
                  {current.notes && (
                    <div>
                      <h3>What changed</h3>
                      <p className={styles.prose}>{current.notes}</p>
                    </div>
                  )}
                  {open && current.reviewGuide && (
                    <div>
                      <h3>What to check</h3>
                      <p className={styles.prose}>{current.reviewGuide}</p>
                    </div>
                  )}
                </div>
                {!open && (
                  <div role="status" className={styles.receipt}>
                    <strong>
                      {approved ? "Approval recorded" : "Feedback recorded"}
                      {current.reviewedAt &&
                        ` · ${formatDay(current.reviewedAt)}`}
                    </strong>
                    {current.reviewNote && (
                      <blockquote className={styles.prose}>
                        {current.reviewNote}
                      </blockquote>
                    )}
                    {!approved && (
                      <p className={styles.hint}>
                        You can review the revision when the team submits a new
                        version.
                      </p>
                    )}
                  </div>
                )}
                {open && !canDecide && (
                  <p className={styles.hint}>
                    You have view-only access to this review.
                  </p>
                )}
                <div className={styles.actions}>
                  {canDecide && (
                    <DeliveryDecision
                      key={current.id}
                      title={delivery.title}
                      version={current.version}
                      versionId={current.id}
                      reviewGuide={current.reviewGuide}
                      notes={current.notes}
                    />
                  )}
                  {demo && (
                    <a
                      href={demo}
                      className={styles.secondary}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open latest build <Icon name="external" />
                    </a>
                  )}
                </div>
                <div className={styles.links}>
                  {walkthrough && (
                    <a
                      href={walkthrough}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Watch walkthrough <Icon name="external" />
                    </a>
                  )}
                  <ProjectQuestion engagementId={id} context={title} />
                </div>
              </div>
              {current.screenshotId && (
                <Screenshot
                  id={current.screenshotId}
                  title={title}
                  gallery={own.flatMap((v) =>
                    v.screenshotId
                      ? [
                          {
                            src:
                              "/api/workspace/documents/" +
                              v.screenshotId +
                              "?preview=1",
                            title: delivery.title + ", version " + v.version,
                          },
                        ]
                      : []
                  )}
                />
              )}
            </div>
            <History versions={own} title={delivery.title} />
          </article>
        );
      })}
    </div>
  );
}
