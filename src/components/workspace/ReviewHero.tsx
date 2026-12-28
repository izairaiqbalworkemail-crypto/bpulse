import Link from "next/link";

import { DeliveryDecision } from "./DeliveryDecision";
import { Icon } from "./Icon";
import { formatDay } from "@/lib/workspace/format";
import styles from "@/app/workspace/workspace.module.css";

export type HeroDeliverable = {
  id: string;
  title: string;
  summary: string | null;
  status: string;
};

export type HeroVersion = {
  id: string;
  version: number;
  status: string;
  notes: string | null;
  demoUrl: string | null;
  submittedAt: Date | null;
};

export type HeroUpdate = {
  title: string;
  changed: string;
  clientCanTest: string | null;
  engineerName: string | null;
  publishedAt: Date | null;
};

/**
 * The one dominant object on a page: the delivery waiting for the client, or,
 * when nothing is waiting, the latest published update.
 */
export function ReviewHero({
  engagementId,
  deliverable,
  version,
  update,
}: {
  engagementId: string;
  deliverable?: HeroDeliverable | null;
  version?: HeroVersion | null;
  update?: HeroUpdate | null;
}) {
  if (deliverable && version) {
    return (
      <section className={styles.reviewHero} aria-label="Waiting for your review">
        <div className={styles.reviewHeroMain}>
          <p className={styles.reviewHeroLabel}>
            {deliverable.status === "ready" ? "Waiting for you" : "Changes requested"}
          </p>
          <h2 className={styles.reviewHeroTitle}>{deliverable.title}</h2>
          <p className={styles.reviewHeroMeta}>
            Version {version.version}
            {version.submittedAt ? ` · submitted ${formatDay(version.submittedAt)}` : ""}
          </p>
          {deliverable.summary ? <p className={styles.reviewHeroText}>{deliverable.summary}</p> : null}
          {version.notes ? <p className={styles.reviewHeroNote}>{version.notes}</p> : null}
          {version.demoUrl ? (
            <a
              className={styles.reviewHeroLink}
              href={version.demoUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              Open the demonstration
              <Icon name="external" />
            </a>
          ) : null}
        </div>
        <div className={styles.reviewHeroSide}>
          <DeliveryDecision versionId={version.id} status={version.status} canDecide />
        </div>
      </section>
    );
  }

  if (update) {
    return (
      <section className={styles.updateHero} aria-label="Latest update">
        <p className={styles.reviewHeroLabel}>Latest update</p>
        <h2 className={styles.updateHeroTitle}>{update.title}</h2>
        <p className={styles.reviewHeroText}>{update.changed}</p>
        {update.clientCanTest ? (
          <p className={styles.reviewHeroNote}>
            <strong>What you can test.</strong> {update.clientCanTest}
          </p>
        ) : null}
        <p className={styles.reviewHeroMeta}>
          {update.publishedAt ? formatDay(update.publishedAt) : ""}
          {update.engineerName ? ` · ${update.engineerName}` : ""}
        </p>
        <Link className={styles.reviewHeroLink} href={`/workspace/projects/${engagementId}/updates`}>
          All updates
          <Icon name="arrow" />
        </Link>
      </section>
    );
  }

  return null;
}

/** The three supports under the hero. */
export function ProjectTrio({
  engagementId,
  done,
  total,
  next,
  engineers,
}: {
  engagementId: string;
  done: number;
  total: number;
  next: { title: string; targetAt: Date | null; ownerName: string | null; isEstimate: boolean; dependency: string | null } | null;
  engineers?: Array<{ name: string; role: string }>;
}) {
  return (
    <div className={styles.trio}>
      <section className={styles.trioCell}>
        <p className={styles.trioLabel}>Progress</p>
        <p className={styles.trioTitle}>
          {done} of {total} milestones complete
        </p>
        <div className={styles.trioBar} aria-hidden="true">
          <span style={{ width: total ? `${(done / total) * 100}%` : "0%" }} />
        </div>
        <p className={styles.trioMeta}>{total - done ? `${total - done} still open` : "All milestones complete"}</p>
      </section>

      <section className={styles.trioCell}>
        <p className={styles.trioLabel}>What is next</p>
        {next ? (
          <>
            <p className={styles.trioTitle}>{next.title}</p>
            <p className={styles.trioText}>
              {next.isEstimate ? "Estimate" : "Commitment"}
              {next.targetAt ? ` · ${formatDay(next.targetAt)}` : ""}
              {next.ownerName ? ` · ${next.ownerName}` : ""}
            </p>
            {next.dependency ? <p className={styles.trioWarn}>Waiting on: {next.dependency}</p> : null}
          </>
        ) : (
          <p className={styles.trioText}>Nothing is scheduled next.</p>
        )}
        <Link className={styles.reviewHeroLink} href={`/workspace/projects/${engagementId}/roadmap`}>
          Roadmap
          <Icon name="arrow" />
        </Link>
      </section>

      <section className={styles.trioCell}>
        <p className={styles.trioLabel}>Your team</p>
        {engineers && engineers.length ? (
          engineers.map((engineer) => (
            <p key={engineer.name} className={styles.trioPerson}>
              <span>{engineer.name}</span>
              <span className={styles.trioRole}>{engineer.role}</span>
            </p>
          ))
        ) : (
          <p className={styles.trioText}>The studio will name your engineers here.</p>
        )}
        <Link className={styles.reviewHeroLink} href={`/workspace/projects/${engagementId}/deliverables`}>
          Deliveries
          <Icon name="arrow" />
        </Link>
      </section>
    </div>
  );
}
