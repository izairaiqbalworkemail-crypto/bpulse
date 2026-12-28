import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { displayDate } from "@/lib/admin/format";
import { listUpdateQueue } from "@/lib/platform/admin-queries";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  review: "In review",
  published: "Published",
  corrected: "Corrected",
  withdrawn: "Withdrawn",
};

export default async function UpdatesQueue() {
  const updates = await listUpdateQueue();
  const drafts = updates.filter((update) => update.status === "draft" || update.status === "review");
  const published = updates.filter((update) => update.status === "published" || update.status === "corrected");

  return (
    <>
      <AdminPageHead
        eyebrow="Delivery"
        title="Updates"
        lede="Every client-facing engineering update. A draft is private; publishing is a separate, explicit action that notifies the project's clients."
      />

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Needs publishing</h2>
          <p className={styles.sectionNote}>{drafts.length} in draft or review</p>
        </div>
        {drafts.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Update</th>
                  <th scope="col">Project</th>
                  <th scope="col">State</th>
                  <th scope="col">Engineer</th>
                  <th scope="col">Written</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {drafts.map((update) => (
                  <tr key={update.id}>
                    <td className={styles.cellStrong}>{update.title}</td>
                    <td>{update.engagementName}</td>
                    <td>
                      <span className={update.status === "review" ? styles.badgeHot : styles.badge}>
                        {STATUS_LABEL[update.status] ?? update.status}
                      </span>
                    </td>
                    <td>{update.engineerName ?? "—"}</td>
                    <td className={styles.cellMute}>{displayDate(update.createdAt)}</td>
                    <td className={styles.cellActions}>
                      <Link className={styles.link} href={`/admin/projects/${update.engagementId}/updates`}>
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Nothing waiting</p>
            <p className={styles.emptyBody}>No draft update is waiting for review.</p>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Published</h2>
          <p className={styles.sectionNote}>{published.length} visible to clients</p>
        </div>
        {published.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Update</th>
                  <th scope="col">Project</th>
                  <th scope="col">Version</th>
                  <th scope="col">Published</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {published.map((update) => (
                  <tr key={update.id}>
                    <td className={styles.cellStrong}>{update.title}</td>
                    <td>{update.engagementName}</td>
                    <td>{update.version}</td>
                    <td className={styles.cellMute}>{update.publishedAt ? displayDate(update.publishedAt) : "—"}</td>
                    <td className={styles.cellActions}>
                      <Link className={styles.link} href={`/admin/projects/${update.engagementId}/updates`}>
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.sectionNote}>No update has been published yet.</p>
        )}
      </section>
    </>
  );
}
