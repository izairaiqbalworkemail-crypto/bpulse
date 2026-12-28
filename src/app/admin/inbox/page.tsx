import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { LeadEditor } from "@/components/admin/LeadEditor";
import { ReplyComposer } from "@/components/admin/ReplyComposer";
import { StatusPicker } from "@/components/admin/StatusPicker";
import { TriageButton } from "@/components/admin/TriageButton";
import { OutcomePicker } from "@/components/admin/OutcomePicker";
import { displayDate, plural, timeAgo } from "@/lib/admin/format";
import { getInboxDetail, queryInbox } from "@/lib/admin/submissions";
import { listOwners } from "@/lib/admin/lead";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

const qualificationOptions = ["unqualified", "contacted", "qualified", "disqualified"] as const;
const statusOptions = ["received", "triaged", "contacted", "awaiting_client", "qualified", "closed"] as const;

function buildHref(base: Record<string, string | undefined>, patch: Record<string, string | undefined>) {
  const merged = { ...base, ...patch };
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value) search.set(key, value);
  }
  const query = search.toString();
  return query ? `/admin/inbox?${query}` : "/admin/inbox";
}

export default async function AdminInbox({
  searchParams,
}: Readonly<{
  searchParams: Promise<{
    q?: string;
    owner?: string;
    qualification?: string;
    status?: string;
    id?: string;
  }>;
}>) {
  const params = await searchParams;
  const q = params.q?.slice(0, 120) ?? "";
  const owner = params.owner?.slice(0, 120) ?? "";
  const qualification = params.qualification ?? "";
  const status = params.status ?? "";
  const selectedId = params.id ?? "";

  const [rows, owners, detail] = await Promise.all([
    queryInbox({ q, owner, qualification, status, limit: 120 }),
    listOwners(),
    selectedId ? getInboxDetail(selectedId) : Promise.resolve(null),
  ]);

  const activeFilters = [q, owner, qualification, status].filter(Boolean).length;
  const base = { q, owner, qualification, status };

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Inbox"
        lede="Every enquiry, with the lead state beside it. Open one to read it, assign it and set the next action without leaving the list."
        actions={
          <span className={styles.sectionNote}>
            {plural(rows.length, "enquiry", "enquiries")}
            {activeFilters ? " matching" : " open"}
          </span>
        }
      />

      <form method="get" action="/admin/inbox" className={styles.filters} role="search">
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Search</span>
          <input
            className={styles.input}
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Name, email, type or text"
            aria-label="Search enquiries"
          />
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Owner</span>
          <input
            className={styles.input}
            name="owner"
            list="admin-owner-options"
            defaultValue={owner}
            placeholder="any"
            aria-label="Filter by owner"
          />
          <datalist id="admin-owner-options">
            {owners.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Qualification</span>
          <select className={styles.select} name="qualification" defaultValue={qualification}>
            <option value="">any</option>
            {qualificationOptions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Status</span>
          <select className={styles.select} name="status" defaultValue={status}>
            <option value="">any</option>
            {statusOptions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <button type="submit" className={styles.button}>
          Apply
        </button>
        {activeFilters > 0 ? (
          <Link href="/admin/inbox" className={styles.buttonQuiet}>
            Clear {activeFilters}
          </Link>
        ) : null}
      </form>

      <div className={styles.split} data-selected={!!selectedId}>
        <div className={styles.tableWrap}>
          {rows.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>No enquiry matches</p>
              <p className={styles.emptyBody}>
                {activeFilters
                  ? "Clear the filters to see the whole queue."
                  : "The first enquiry will appear here the moment it is stored."}
              </p>
            </div>
          ) : (
            <div>
              {rows.map((row) => {
                const active = row.id === selectedId;
                return (
                  <Link
                    key={row.id}
                    href={buildHref(base, { id: row.id })+"#details"}
                    className={`${styles.listItem} ${active ? styles.listItemActive : ""}`}
                    aria-current={active ? "true" : undefined}
                  >
                    <span className={styles.listMain}>
                      <span className={styles.listTitle}>
                        {row.email ?? row.type}
                        {row.owner ? ` · ${row.owner}` : ""}
                      </span>
                      <span className={styles.listMeta}>
                        {row.type}
                        {row.qualification ? ` · ${row.qualification}` : ""}
                        {row.nextAction ? ` · ${row.nextAction}` : ""}
                        {row.replies.length ? ` · ${plural(row.replies.length, "reply", "replies")}` : ""}
                      </span>
                    </span>
                    <span className={styles.listSide}>
                      <span className={styles.cellMono}>{timeAgo(row.createdAt)}</span>
                      {row.due === "overdue" ? (
                        <span className={`${styles.badge} ${styles.badgeHot}`}>overdue</span>
                      ) : row.status === "awaiting_client" ? (
                        <span className={`${styles.badge} ${styles.badgeQuiet}`}>waiting</span>
                      ) : null}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <aside id="details" className={styles.detail} aria-label="Enquiry detail">
          {!detail ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Select an enquiry</p>
              <p className={styles.emptyBody}>
                The full brief, the lead record and every published reply appear here.
              </p>
            </div>
          ) : (
            <>
              <div className={styles.detailHead}>
                <div>
                  <h2 className={styles.detailTitle}>{detail.email ?? detail.type}</h2>
                  <p className={styles.detailMeta}>
                    {detail.type} · {displayDate(detail.createdAt)} · {detail.status}
                  </p>
                </div>
                <span className={`${styles.badge} ${detail.due === "overdue" ? styles.badgeHot : styles.badgeQuiet}`}>
                  {detail.due === "overdue" ? "overdue" : detail.outcome}
                </span>
              </div>

              <div className={styles.detailBody}>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Submitted</span>
                  <span className={styles.detailValue}>
                    {Object.entries(detail.payload)
                      .filter(([key, value]) => typeof value === "string" && value && key !== "origin" && key !== "referral")
                      .slice(0, 6)
                      .map(([key, value]) => (
                        <span key={key} style={{ display: "block" }}>
                          <strong style={{ fontWeight: 600, color: "var(--ink)" }}>{key}: </strong>
                          {String(value).slice(0, 400)}
                        </span>
                      ))}
                  </span>
                </div>

                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Attribution</span>
                  <span className={styles.detailValue}>
                    {detail.source ?? "no source"}
                    {detail.email ? ` · ${detail.email}` : ""}
                  </span>
                </div>

                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Workflow status</span>
                  <div className={styles.formActions}>
                    <StatusPicker id={detail.id} current={detail.status} />
                    {detail.status === "received" && <TriageButton id={detail.id} />}
                  </div>
                </div>

                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Commercial outcome</span>
                  <div className={styles.detailValue}>
                    <OutcomePicker
                      id={detail.id}
                      current={detail.outcome}
                      valueUsd={detail.valueUsd}
                    />
                  </div>
                </div>

                <details key={detail.id}>
                  <summary className={styles.link}>Lead assignment and next action</summary>
                <LeadEditor
                  submissionId={detail.id}
                  initial={{
                    owner: detail.owner ?? "",
                    qualification: detail.qualification ?? "",
                    nextAction: detail.nextAction ?? "",
                    nextActionAt: detail.nextActionAt ?? "",
                    firstResponseAt: detail.firstResponseAt ?? "",
                    proposalStatus: detail.proposalStatus ?? "none",
                    internalNotes: detail.internalNotes ?? "",
                  }}
                />

                </details>

                {detail.email ? (
                  <ReplyComposer
                    to={detail.email}
                    subject={`bpulse follow-up: ${detail.type}`}
                    submissionId={detail.id}
                    replies={detail.replies}
                  />
                ) : (
                  <p className={styles.sectionNote}>No address on this enquiry, so no reply can be sent.</p>
                )}

                <p className={styles.sectionNote}>
                  <Link className={styles.link} href={`/admin/pipeline?lead=${detail.id}`}>
                    Open the full lead record
                  </Link>
                </p>
              </div>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
