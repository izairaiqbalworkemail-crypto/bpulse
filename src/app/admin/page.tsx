import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { legacyAdminViews } from "@/components/admin/navItems";
import { getOverview } from "@/lib/admin/overview";
import { countLabel, plural, timeAgo } from "@/lib/admin/format";

import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

const kindLabel: Record<string, string> = {
  enquiry: "Enquiry",
  reply: "Reply published",
  lead: "Lead updated",
};

export default async function AdminOverview({
  searchParams,
}: Readonly<{ searchParams: Promise<{ view?: string }> }>) {
  // A bookmark from the single-page desk still lands on the right section.
  const params = await searchParams;
  if (params.view) {
    const target = legacyAdminViews[params.view];
    if (target) redirect(target);
  }

  const overview = await getOverview();
  const attention = overview.stats.filter((stat) => stat.hot);
  const failures = overview.stats.filter((stat) => stat.id === "sync")[0];

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Overview"
        lede="What needs a person today, in the order it needs them. Every figure is counted from the live database on this request."
        actions={
          <Link href="/admin/inbox" className={styles.button}>
            Open inbox
          </Link>
        }
      />

      {attention.length > 0 ? (
        <section className={styles.section} aria-labelledby="attention">
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle} id="attention">
              Needs attention
            </h2>
            <span className={styles.sectionNote}>
              {plural(attention.length, "item")} requiring a human decision
            </span>
          </div>
          <div className={styles.stats}>
            {attention.map((stat) => (
              <Link key={stat.id} href={stat.href} className={`${styles.stat} ${styles.statHot}`}>
                <span className={styles.statLabel}>{stat.label}</span>
                <span className={styles.statValue}>{countLabel(stat.value)}</span>
                <span className={styles.statNote}>{stat.note}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>Nothing is waiting on a person</p>
          <p className={styles.emptyBody}>
            No unassigned lead, no overdue follow-up and no unanswered new enquiry.
          </p>
        </div>
      )}

      <section className={styles.section} aria-labelledby="all">
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle} id="all">
            Everything else
          </h2>
          <span className={styles.sectionNote}>
            Counted at {timeAgo(overview.checkedAt)}
          </span>
        </div>
        <div className={styles.stats}>
          {overview.stats
            .filter((stat) => !stat.hot)
            .map((stat) => (
              <Link key={stat.id} href={stat.href} className={styles.stat}>
                <span className={styles.statLabel}>{stat.label}</span>
                <span className={styles.statValue}>{countLabel(stat.value)}</span>
                <span className={styles.statNote}>{stat.note}</span>
              </Link>
            ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="activity">
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle} id="activity">
            Recent operational activity
          </h2>
          <span className={styles.sectionNote}>
            Enquiries, published replies and lead changes, newest first
          </span>
        </div>
        {overview.activity.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No activity yet</p>
            <p className={styles.emptyBody}>
              The first enquiry will appear here the moment it is stored.
            </p>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <div className={styles.feed}>
              {overview.activity.map((item) => (
                <div className={styles.feedItem} key={`${item.kind}-${item.id}-${item.at}`}>
                  <span
                    className={`${styles.feedDot} ${item.kind === "enquiry" ? styles.feedDotHot : ""}`}
                    aria-hidden="true"
                  />
                  <div className={styles.feedBody}>
                    <p className={styles.feedText}>
                      <strong>{kindLabel[item.kind] ?? item.kind}</strong>
                      {item.title ? ` · ${item.title}` : ""}
                      {item.detail ? ` · ${item.detail}` : ""}
                    </p>
                    <p className={styles.feedMeta}>
                      {timeAgo(item.at)}
                      {item.id ? (
                        <>
                          {" · "}
                          <Link className={styles.link} href={`/admin/pipeline?lead=${item.id}`}>
                            Open lead
                          </Link>
                        </>
                      ) : null}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {failures && !overview.syncAvailable ? (
        <p className={styles.sectionNote} style={{ marginTop: 14 }}>
          Synchronization failures cannot be read on this deployment. That is not the same as zero.
        </p>
      ) : null}
    </>
  );
}
