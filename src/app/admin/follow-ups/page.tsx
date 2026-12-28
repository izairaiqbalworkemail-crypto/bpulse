import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { ReplyComposer } from "@/components/admin/ReplyComposer";
import { displayDate, plural } from "@/lib/admin/format";
import { queryLeads } from "@/lib/admin/lead";
import { listFollowUpQueue } from "@/lib/admin/submissions";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminFollowUps({
  searchParams,
}: Readonly<{ searchParams: Promise<{ due?: string }> }>) {
  const params = await searchParams;
  const due = params.due ?? "overdue";

  const [leads, reports] = await Promise.all([
    queryLeads({ due, limit: 120 }),
    listFollowUpQueue(120),
  ]);

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Follow-ups"
        lede="Two kinds of chasing: the next action you promised a client, and the report you sent that has been opened but not answered."
        actions={
          <span className={styles.sectionNote}>
            {plural(leads.length, "lead action")} · {plural(reports.length, "report chase")}
          </span>
        }
      />

      <div className={styles.filters}>
        <span className={styles.fieldLabel}>Next action window</span>
        <div className={styles.headActions}>
          {(["overdue", "today", "upcoming"] as const).map((value) => (
            <Link
              key={value}
              href={`/admin/follow-ups?due=${value}`}
              className={value === due ? styles.button : styles.buttonQuiet}
              aria-current={value === due ? "page" : undefined}
            >
              {value}
            </Link>
          ))}
        </div>
      </div>

      <section className={styles.section} aria-labelledby="lead-follow">
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle} id="lead-follow">
            Lead follow-ups · {due}
          </h2>
          <span className={styles.sectionNote}>The next action date has arrived or passed</span>
        </div>
        <div className={styles.tableWrap}>
          {leads.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Nothing due {due}</p>
              <p className={styles.emptyBody}>
                {due === "overdue"
                  ? "No lead has a next action date in the past."
                  : "No lead has a next action in this window."}
              </p>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Enquiry</th>
                  <th>Owner</th>
                  <th>Next action</th>
                  <th>Due</th>
                  <th>Qualification</th>
                  <th aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.submissionId}>
                    <td data-field="Enquiry">
                      <span className={styles.cellStrong}>{lead.email ?? lead.type}</span>
                      <div className={styles.cellMono + " " + styles.cellMute}>{lead.type}</div>
                    </td>
                    <td data-field="Owner" className={lead.owner ? styles.cellStrong : styles.cellMute}>
                      {lead.owner ?? "unassigned"}
                    </td>
                    <td data-field="Next action">{lead.nextAction ?? <span className={styles.cellMute}>none</span>}</td>
                    <td data-field="Due"
                      className={styles.cellMono}
                      style={lead.due === "overdue" ? { color: "var(--bp-coral)" } : undefined}
                    >
                      {lead.due === "overdue" ? "overdue · " : ""}
                      {displayDate(lead.nextActionAt)}
                    </td>
                    <td data-field="Qualification">
                      {lead.qualification ? (
                        <span className={styles.badge}>{lead.qualification}</span>
                      ) : (
                        <span className={styles.cellMute}>not set</span>
                      )}
                    </td>
                    <td data-field="Action" className={styles.cellActions}>
                      <Link href={`/admin/pipeline?lead=${lead.submissionId}`} className={styles.link}>
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="report-chase">
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle} id="report-chase">
            Report chases
          </h2>
          <span className={styles.sectionNote}>
            Sent seven days or more ago, opened at least once, no reply logged
          </span>
        </div>
        <div className={styles.tableWrap}>
          {reports.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>No report needs chasing</p>
              <p className={styles.emptyBody}>
                Every sent report either has a reply or has not been opened yet.
              </p>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Sent to</th>
                  <th>Sent</th>
                  <th>Days</th>
                  <th>Opens</th>
                  <th>Status</th>
                  <th aria-label="Action" />
                </tr>
              </thead>
              <tbody>
                {reports.map((row) => (
                  <tr key={row.slug}>
                    <td data-field="Company" className={styles.cellStrong}>{row.company}</td>
                    <td data-field="Sent to">{row.sentTo ?? <span className={styles.cellMute}>not logged</span>}</td>
                    <td data-field="Sent" className={styles.cellMono}>{displayDate(row.sentAt)}</td>
                    <td data-field="Days" className={styles.cellMono}>{row.daysSinceSent}</td>
                    <td data-field="Opens" className={styles.cellMono}>{row.openCount}</td>
                    <td data-field="Status" className={styles.cellMono}>{row.status}</td>
                    <td data-field="Action" className={styles.cellActions}>
                      {row.sentTo ? (
                        <ReplyComposer
                          to={row.sentTo}
                          subject={`bpulse follow-up: ${row.company}`}
                        />
                      ) : (
                        <span className={styles.cellMute}>No address</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
