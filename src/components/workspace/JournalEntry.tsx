import { DeliveryImage } from "./DeliveryImage";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Portrait, initialsOf } from "@/components/pulse/Portrait";
import { findSpecialist } from "@/content/specialists";
import { demonstrationLink } from "@/lib/platform/update-link";
import type { ProjectUpdate } from "@/lib/db/schema";
import { Icon } from "./Icon";
import styles from "./journal.module.css";

export function JournalEntry({
  update,
  engineer,
  milestone,
  timeZone,
  preview = false,
  children,
}: {
  update: Pick<
    ProjectUpdate,
    | "id"
    | "engagementId"
    | "version"
    | "engineerName"
    | "engineerSlug"
    | "evidenceUrl"
    | "screenshotId"
    | "publishedAt"
    | "status"
    | "title"
    | "changed"
    | "whyItMatters"
    | "clientCanTest"
    | "nextStep"
    | "technicalNote"
  >;
  engineer?: { role: string; slug: string | null };
  milestone?: { id: string; title: string };
  timeZone: string;
  preview?: boolean;
  children?: ReactNode;
}) {
  const name = update.engineerName?.trim() || "The studio";
  const slug = update.engineerSlug || engineer?.slug;
  const person = slug ? findSpecialist(slug) : undefined;
  const profile = person?.name === name ? person : undefined;
  const demonstration = demonstrationLink(update.evidenceUrl);
  const image = update.screenshotId
    ? `/api/${preview ? "admin" : "workspace"}/documents/${update.screenshotId}?preview=1`
    : null;
  const published = update.publishedAt;
  return (
    <article
      className={styles.entry}
      id={`update-${update.id}-v${update.version}`}
    >
      <header className={styles.author}>
        {profile ? (
          <Portrait person={profile} sizes="44px" className={styles.avatar} />
        ) : (
          <span className={styles.avatar} aria-hidden="true">
            {initialsOf(name)}
          </span>
        )}
        <div className={styles.byline}>
          {profile ? (
            <Link href={`/team/${profile.id}`}>{name}</Link>
          ) : (
            <strong>{name}</strong>
          )}
          {engineer?.role && <span>{engineer.role}</span>}
        </div>
        {published && (
          <div className={styles.date}>
            {update.status === "corrected" && <span>Corrected · </span>}
            <time dateTime={published.toISOString()}>
              {published.toLocaleDateString("en-GB", {
                timeZone,
                month: "short",
                year: "numeric",
                day: "numeric",
              })}
            </time>
          </div>
        )}
      </header>
      <div className={styles.story}>
        <h2>{update.title}</h2>
        <p>{update.changed}</p>
        {update.whyItMatters && <p>{update.whyItMatters}</p>}
        {image && (
          <DeliveryImage
            src={image}
            title={update.title}
            className={styles.image}
          >
            {/* Private image requests must carry the viewer's own session. */}
            <Image
              unoptimized
              width={1280}
              height={720}
              src={image}
              alt={`Screenshot for ${update.title}. Open full size`}
              loading="lazy"
            />
          </DeliveryImage>
        )}
        {(update.clientCanTest || demonstration) && (
          <div className={styles.test}>
            {update.clientCanTest && (
              <div>
                <strong>What to try</strong>
                <p>{update.clientCanTest}</p>
              </div>
            )}
            {demonstration && (
              <a
                className={styles.demo}
                href={demonstration}
                target="_blank"
                rel="noopener noreferrer"
              >
                Try the latest build <Icon name="external" />
              </a>
            )}
          </div>
        )}
        {update.nextStep && (
          <p>
            <strong>Next step</strong> · {update.nextStep}
          </p>
        )}
        {update.technicalNote && (
          <details className={styles.detail}>
            <summary>Technical details</summary>
            <p>{update.technicalNote}</p>
          </details>
        )}
      </div>
      {(milestone || children) && (
        <footer className={styles.footer}>
          {milestone &&
            (preview ? (
              <span>{milestone.title}</span>
            ) : (
              <Link
                href={`/workspace/projects/${update.engagementId}/roadmap#milestone-${milestone.id}`}
              >
                <Icon name="project" />
                {milestone.title}
              </Link>
            ))}
          {children}
        </footer>
      )}
    </article>
  );
}
