import { DeliveryImage } from "./DeliveryImage";
import Image from "next/image";
import Link from "next/link";
import { formatDay } from "@/lib/workspace/format";
import { deliveryImage, deliveryLink } from "@/lib/platform/delivery-media";
import type { getProjectOverview } from "@/lib/platform/queries";
import type { getProjectAdmin } from "@/lib/platform/admin-queries";
import { ProjectQuestion } from "./ProjectQuestion";
import { Icon } from "./Icon";
import s from "./overview.module.css";

export type OverviewData = NonNullable<Awaited<ReturnType<typeof getProjectOverview>>>;
type PreviewData = NonNullable<Awaited<ReturnType<typeof getProjectAdmin>>>;

export function ReviewHero({
  data,
  preview = false,
}: {
  data: OverviewData | PreviewData;
  preview?: boolean;
}) {
  const { engagement, versions, deliverables } = data;
  const base = "/workspace/projects/" + engagement.id;
  const candidates = deliverables
    .flatMap((delivery) => {
      const current = versions.find((v) => v.deliverableId === delivery.id);
      return current &&
        ["ready", "changes_requested", "approved"].includes(delivery.status) &&
        current.status !== "withdrawn"
        ? [{ delivery, current }]
        : [];
    })
    .sort(
      (a, b) =>
        Number(b.delivery.status === "ready") - Number(a.delivery.status === "ready") ||
        (b.current.submittedAt?.valueOf() ?? 0) - (a.current.submittedAt?.valueOf() ?? 0)
    );
  const { delivery, current } = candidates[0] || {};
  const review = delivery?.status === "ready" && current?.status === "submitted";
  const changes = delivery?.status === "changes_requested";
  const update = !current
    ? data.updates.find((u) => ["published", "corrected"].includes(u.status))
    : undefined;
  const imageId = current?.screenshotId || update?.screenshotId || engagement.coverId;
  const caption = imageId === engagement.coverId ? "Project cover" : current ? "Delivery preview" : "Update preview";
  const image =
    imageId && (!("documents" in data) || data.documents.some((d) => d.id === imageId && deliveryImage(d)))
      ? `/api/${preview ? "admin" : "workspace"}/documents/${imageId}?preview=1`
      : null;
  const title = delivery?.title || update?.title || "Project brief";
  const summary =
    delivery?.summary ||
    update?.changed ||
    (!current && (engagement.summary || "Your team will share the first progress update here."));
  const guide = changes ? current?.reviewNote : current?.reviewGuide || update?.clientCanTest;
  const demo = deliveryLink(current?.demoUrl || update?.evidenceUrl);
  const video = deliveryLink(current?.walkthroughUrl);
  const status = review
    ? "Ready for your review"
    : changes
      ? "Changes requested"
      : current
        ? "Approved"
        : update
          ? "Latest update"
          : "Getting started";
  const when = current?.submittedAt || update?.publishedAt;
  const destination = current
    ? base + "/deliverables#delivery-" + delivery.id
    : base + (update ? "/updates" : "/roadmap");
  const button = review
    ? "Review delivery"
    : current
      ? "View delivery"
      : update
        ? "Read update"
        : "View roadmap";
  return (
    <article data-review={review} className={`${s.feature} ${image ? s.illustrated : ""}`}>
      <div className={s.copy}>
        <div className={s.meta}>
          <span className={review ? s.ready : s.state}>{status}</span>
          {current && <span>Version {current.version}</span>}
          {when && <time dateTime={when.toISOString()}>{formatDay(when)}</time>}
        </div>
        <h2>{title}</h2>
        {summary && <p className={s.summary}>{summary}</p>}
        {current?.notes && current.notes !== summary && (
          <p className={s.change}>
            <strong>What changed</strong> {current.notes}
          </p>
        )}
        {image && guide && (
          <p className={s.change}>
            <strong>{changes ? "Your feedback" : review ? "Review focus" : "Try"}</strong> {guide}
          </p>
        )}
        {!preview && (
          <>
            <div className={s.actions}>
              <Link className={s.primary} href={destination}>
                {button}
                <Icon name="arrow" />
              </Link>
              {demo && (
                <a className={s.secondary} href={demo} target="_blank" rel="noopener noreferrer">
                  Open latest build
                  <Icon name="external" />
                </a>
              )}
            </div>
            <div className={s.more}>
              <ProjectQuestion
                engagementId={engagement.id}
                context={current ? `${title}, version ${current.version}` : title}
              />
              {video && (
                <a href={video} target="_blank" rel="noopener noreferrer">
                  Watch walkthrough <Icon name="external" />
                </a>
              )}
            </div>
          </>
        )}
      </div>
      {image ? (
        <DeliveryImage caption={caption} className={s.product} src={image} title={imageId === engagement.coverId ? engagement.name + " project cover" : title}>
          <div className={s.caption}><Icon name="delivery"/>{caption} <strong>View full size <Icon name="external"/></strong></div>
          <Image
            unoptimized
            priority
            width={1100}
            height={760}
            src={image}
            alt={imageId === engagement.coverId ? engagement.name + " project cover" : title + " preview"}
          />

        </DeliveryImage>
      ) : guide ? (
        <div className={s.guide}>
          <Icon name={changes ? "message" : "decisions"} />
          <h3>{changes ? "Your feedback" : review ? "What to check" : "What to try"}</h3>
          <p>{guide}</p>
        </div>
      ) : null}
    </article>
  );
}
