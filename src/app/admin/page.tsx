import Link from "next/link";
import { redirect } from "next/navigation";
import { and, asc, count, eq, inArray, ne, sql } from "drizzle-orm";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { legacyAdminViews } from "@/components/admin/navItems";
import { getOverview } from "@/lib/admin/overview";
import { countLabel, timeAgo } from "@/lib/admin/format";
import { getDb } from "@/lib/db";
import { milestones, engagements, deliverables } from "@/lib/db/schema";
import { milestoneSummary } from "@/lib/platform/milestone-summary";

import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

const actions: Record<
  string,
  { icon: AdminIconName; label: string; href?: string }
> = {
  unreadConversations: { icon: "conversations", label: "Unread conversations" },
  overdue: { icon: "follow", label: "Overdue follow-ups" },
  new: { icon: "inbox", label: "New enquiries" },
  unassigned: {
    icon: "clients",
    label: "Unassigned leads",
    href: "/admin/inbox?owner=unassigned",
  },
};
const events = {
  enquiry: { icon: "inbox", label: "Enquiry received" },
  reply: { icon: "conversations", label: "Reply published" },
  lead: { icon: "pipeline", label: "Lead updated" },
} as const;

async function deliveryOverview() {
  const db = getDb();
  const [dates, totals, [active]] = await Promise.all([
    db
      .select({
        id: milestones.id,
        projectId: engagements.id,
        project: engagements.name,
        zone: engagements.timeZone,
        title: milestones.title,
        status: milestones.status,
        targetAt: milestones.targetAt,
        isEstimate: milestones.isEstimate,
      })
      .from(milestones)
      .innerJoin(engagements, eq(engagements.id, milestones.engagementId))
      .where(
        and(
          inArray(engagements.stage, ["active", "scoping", "paused"]),
          ne(milestones.status, "completed")
        )
      )
      .orderBy(
        sql`case when ${milestones.status} = 'blocked' then 0 else 1 end`,
        asc(milestones.targetAt),
        asc(milestones.id)
      )
      .limit(5),
    db
      .select({ status: deliverables.status, total: count() })
      .from(deliverables)
      .where(
        inArray(deliverables.status, ["ready", "changes_requested", "approved"])
      )
      .groupBy(deliverables.status),
    db
      .select({ total: count() })
      .from(engagements)
      .where(eq(engagements.stage, "active")),
  ]);
  return {
    dates,
    totals: Object.fromEntries(totals.map((row) => [row.status, row.total])),
    active: active.total,
  };
}

export default async function AdminOverview({
  searchParams,
}: Readonly<{ searchParams: Promise<{ view?: string }> }>) {
  const { view } = await searchParams;
  if (view && legacyAdminViews[view]) redirect(legacyAdminViews[view]);
  const [overview, delivery] = await Promise.all([
    getOverview(),
    deliveryOverview().catch(() => null),
  ]);
  const queues = Object.entries(actions).flatMap(([id, action]) => {
    const stat = overview.stats.find((item) => item.id === id);
    return stat ? [{ ...stat, ...action }] : [];
  });
  const reviews = [
    {
      label: "In review",
      count: delivery?.totals.ready ?? 0,
      color: "#94c8ff",
    },
    {
      label: "Changes requested",
      count: delivery?.totals.changes_requested ?? 0,
      color: "#ffc187",
    },
    {
      label: "Approved",
      count: delivery?.totals.approved ?? 0,
      color: "#69e3c1",
    },
  ];
  const reviewCount = reviews.reduce((total, item) => total + item.count, 0);
  const secondary = overview.stats.filter((item) => !actions[item.id]);
  return (
    <>
      <AdminPageHead
        eyebrow={new Intl.DateTimeFormat("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          timeZone: "UTC",
        }).format(new Date(overview.checkedAt))}
        title="Studio overview"
        actions={
          <>
            <Link href="/admin/projects" className={styles.buttonQuiet}>
              <AdminIcon name="projects" />
              Projects
            </Link>
            <Link href="/admin/inbox" className={styles.button}>
              <AdminIcon name="inbox" />
              Open inbox
            </Link>
          </>
        }
      />
      <section className={styles.queue} aria-label="Work queues">
        {queues.map((item) => (
          <Link
            className={styles.queueItem}
            key={item.id}
            href={item.href}
            data-hot={item.hot}
            data-late={item.id === "overdue" && item.hot}
          >
            <span>
              <AdminIcon name={item.icon} />
              {item.label}
            </span>
            <strong data-unavailable={item.value == null || undefined}>
              {countLabel(item.value, "Unavailable")}
            </strong>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M4 10h12m-5-5 5 5-5 5" />
            </svg>
          </Link>
        ))}
      </section>
      <div className={styles.desk}>
        <div>
          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Delivery schedule</h2>
              <Link href="/admin/projects" className={styles.link}>
                {delivery
                  ? delivery.active +
                    (delivery.active === 1
                      ? " active project"
                      : " active projects")
                  : "All projects"}
              </Link>
            </div>
            <div className={styles.tableWrap}>
              {!delivery ? (
                <p className={styles.empty}>
                  Schedule unavailable. Open Projects to check milestones.
                </p>
              ) : (
                <>
                  {delivery.dates.length ? (
                    delivery.dates.map((row) => {
                      const status = milestoneSummary(row, row.zone);
                      return (
                        <Link
                          className={styles.commitment}
                          key={row.id}
                          href={`/admin/projects/${row.projectId}/milestones`}
                        >
                          <span
                            className={`${styles.badge} ${status.delayed || row.status === "blocked" ? styles.badgeHot : ""}`}
                          >
                            {status.label}
                          </span>
                          <span>
                            <strong>{row.title}</strong>
                            <small>{row.project}</small>
                          </span>
                          <span>{status.date ?? "No target date"}</span>
                        </Link>
                      );
                    })
                  ) : (
                    <p className={styles.empty}>
                      No open milestones in current projects.
                    </p>
                  )}
                </>
              )}
            </div>
          </section>
          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Studio activity</h2>
              <span className={styles.sectionNote}>Newest first</span>
            </div>
            <div className={styles.tableWrap}>
              {!overview.activity.length ? (
                <p className={styles.empty}>No recent activity to show.</p>
              ) : (
                overview.activity.map((item) => (
                  <Link
                    className={styles.activity}
                    key={item.kind + item.id + item.at}
                    href={
                      item.kind === "lead"
                        ? `/admin/pipeline?lead=${item.id}`
                        : `/admin/inbox?id=${item.id}`
                    }
                  >
                    <AdminIcon name={events[item.kind].icon} />
                    <span>
                      <strong>{events[item.kind].label}</strong>
                      <small>
                        {[item.title, item.detail].filter(Boolean).join(" · ")}
                      </small>
                    </span>
                    <time dateTime={item.at}>{timeAgo(item.at)}</time>
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>
        <section className={styles.section}>
          {delivery && (
            <Link className={styles.reviewChart} href="/admin/deliverables">
              <h2>
                Delivery reviews <span aria-hidden="true">↗</span>
              </h2>
              {reviewCount ? (
                <>
                  <div className={styles.ring}>
                    <svg aria-hidden="true" viewBox="0 0 120 120" fill="none">
                      {reviews.map((item, index) => {
                        const prior = reviews
                          .slice(0, index)
                          .reduce((n, row) => n + row.count, 0);
                        return (
                          <circle
                            key={item.label}
                            cx="60"
                            cy="60"
                            r="52"
                            pathLength="100"
                            stroke={item.color}
                            strokeWidth="10"
                            strokeDasharray={`${(item.count * 100) / reviewCount} 100`}
                            strokeDashoffset={(-prior * 100) / reviewCount}
                          />
                        );
                      })}
                    </svg>
                    <strong>{reviewCount}</strong>
                    <small>Total</small>
                  </div>
                  {reviews.map((item) => (
                    <span className={styles.legend} key={item.label}>
                      <span style={{ backgroundColor: item.color }} />
                      {item.label}
                      <strong>{item.count}</strong>
                    </span>
                  ))}
                </>
              ) : (
                <p>
                  Once work goes to clients, you’ll see approvals and requested
                  changes here.
                </p>
              )}
            </Link>
          )}
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Operations</h2>
          </div>
          <div className={styles.tableWrap}>
            {[...secondary]
              .sort((a, b) => Number(b.hot) - Number(a.hot))
              .map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={styles.metric}
                  data-hot={item.hot}
                >
                  <span>{item.label}</span>
                  <strong data-unavailable={item.value == null || undefined}>
                    {countLabel(item.value, "Unavailable")}
                  </strong>
                </Link>
              ))}
          </div>
          <p className={styles.asOf}>
            Updated {new Date(overview.checkedAt).toISOString().slice(11, 16)}{" "}
            UTC
          </p>
        </section>
      </div>
    </>
  );
}
