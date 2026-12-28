import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { LeadEditor } from "@/components/admin/LeadEditor";
import { displayDate, plural, timeAgo } from "@/lib/admin/format";
import {
  getLead,
  listOwners,
  queryLeads,
  summariseLeads,
} from "@/lib/admin/lead";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

const qualificationOptions = [
  "unqualified",
  "contacted",
  "qualified",
  "disqualified",
] as const;
const proposalOptions = [
  "none",
  "draft",
  "sent",
  "accepted",
  "declined",
] as const;
const dueOptions = ["overdue", "today", "upcoming", "scheduled"] as const;

type PipelineParams = {
  q?: string;
  owner?: string;
  qualification?: string;
  proposal?: string;
  due?: string;
  lead?: string;
  sort?: string;
};

function href(base: PipelineParams, patch: Partial<PipelineParams>): string {
  const merged = { ...base, ...patch };
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value) search.set(key, value);
  }
  const query = search.toString();
  return query ? `/admin/pipeline?${query}` : "/admin/pipeline";
}

export default async function AdminPipeline({
  searchParams,
}: Readonly<{ searchParams: Promise<PipelineParams> }>) {
  const params = await searchParams;
  const filters: PipelineParams = {
    sort: ["owner", "recent", "due"].includes(params.sort ?? "")
      ? params.sort
      : "",
    q: params.q?.slice(0, 120) ?? "",
    owner: params.owner?.slice(0, 120) ?? "",
    qualification: params.qualification ?? "",
    proposal: params.proposal ?? "",
    due: params.due ?? "",
  };
  const selectedId = params.lead ?? "";

  const [rows, owners, selected] = await Promise.all([
    queryLeads({
      q: filters.q,
      owner: filters.owner,
      qualification: filters.qualification,
      proposal: filters.proposal,
      due: filters.due,
      limit: 120,
    }),
    listOwners(),
    selectedId ? getLead(selectedId) : Promise.resolve(null),
  ]);

  if (filters.sort === "owner")
    rows.sort((a, b) => (a.owner || "~").localeCompare(b.owner || "~"));
  if (filters.sort === "recent")
    rows.sort(
      (a, b) =>
        Date.parse(String(b.createdAt)) - Date.parse(String(a.createdAt))
    );
  if (filters.sort === "due")
    rows.sort(
      (a, b) =>
        (a.nextActionAt ? Date.parse(String(a.nextActionAt)) : Infinity) -
        (b.nextActionAt ? Date.parse(String(b.nextActionAt)) : Infinity)
    );
  const summary = summariseLeads(rows);
  const activeFilters = Object.values(filters).filter(Boolean).length;

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Pipeline"
        lede="Track ownership and the next step for each lead. Sorting applies to the first 120 matches."
        actions={
          <span className={styles.sectionNote}>
            {plural(summary.total, "lead")} · {summary.overdue} overdue ·{" "}
            {summary.unassigned} unassigned
          </span>
        }
      />

      <form
        method="get"
        action="/admin/pipeline"
        className={styles.filters}
        role="search"
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Search</span>
          <input
            className={styles.input}
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Client, owner, next action or note"
            aria-label="Search the pipeline"
          />
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Owner</span>
          <input
            className={styles.input}
            name="owner"
            list="admin-pipeline-owners"
            defaultValue={filters.owner}
            placeholder="any"
            aria-label="Filter by owner"
          />
          <datalist id="admin-pipeline-owners">
            <option value="unassigned" />
            {owners.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Qualification</span>
          <select
            className={styles.select}
            name="qualification"
            defaultValue={filters.qualification}
          >
            <option value="">any</option>
            {qualificationOptions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Proposal</span>
          <select
            className={styles.select}
            name="proposal"
            defaultValue={filters.proposal}
          >
            <option value="">any</option>
            {proposalOptions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Next action</span>
          <select
            className={styles.select}
            name="due"
            defaultValue={filters.due}
          >
            <option value="">any</option>
            {dueOptions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Sort visible leads</span>
          <select
            className={styles.select}
            name="sort"
            defaultValue={filters.sort}
          >
            <option value="">Default order</option>
            <option value="due">Next action</option>
            <option value="recent">Newest enquiry</option>
            <option value="owner">Owner</option>
          </select>
        </label>
        <button type="submit" className={styles.button}>
          Apply
        </button>
        {activeFilters > 0 ? (
          <Link href="/admin/pipeline" className={styles.buttonQuiet}>
            Clear {activeFilters}
          </Link>
        ) : null}
      </form>

      <div className={styles.split} data-selected={!!selectedId}>
        <div className={styles.tableWrap}>
          {rows.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>No lead matches these filters</p>
              <p className={styles.emptyBody}>
                {activeFilters
                  ? "Clear them to see the whole book."
                  : "A lead record appears the first time an enquiry is given an owner, a qualification or a next action."}
              </p>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Enquiry</th>
                  <th>Owner</th>
                  <th>Qualification</th>
                  <th>Next action</th>
                  <th>Proposal</th>
                  <th>Outcome</th>
                  <th aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const active = row.submissionId === selectedId;
                  return (
                    <tr key={row.submissionId}>
                      <td data-field="Enquiry">
                        <Link
                          href={href(filters, { lead: row.submissionId })+"#details"}
                          className={active ? styles.cellStrong : styles.link}
                        >
                          {row.email ?? row.type}
                        </Link>
                        <div
                          className={`${styles.cellMono} ${styles.cellMute} ${styles.cellTight}`}
                        >
                          {row.type} · {displayDate(row.createdAt)}
                        </div>
                      </td>
                      <td data-field="Owner"
                        className={
                          row.owner ? styles.cellStrong : styles.cellMute
                        }
                      >
                        {row.owner ?? "unassigned"}
                      </td>
                      <td data-field="Qualification">
                        {row.qualification ? (
                          <span className={styles.badge}>
                            {row.qualification}
                          </span>
                        ) : (
                          <span className={styles.cellMute}>not set</span>
                        )}
                      </td>
                      <td data-field="Next action">
                        {row.nextAction ?? (
                          <span className={styles.cellMute}>none</span>
                        )}
                        {row.nextActionAt ? (
                          <div
                            className={`${styles.cellMono} ${styles.cellTight}`}
                            style={
                              row.due === "overdue"
                                ? { color: "var(--bp-coral)" }
                                : { color: "var(--bp-mute)" }
                            }
                          >
                            {row.due === "overdue" ? "overdue · " : ""}
                            {displayDate(row.nextActionAt)}
                          </div>
                        ) : null}
                      </td>
                      <td data-field="Proposal">
                        {row.proposalStatus && row.proposalStatus !== "none" ? (
                          <span
                            className={`${styles.badge} ${
                              row.proposalStatus === "accepted"
                                ? styles.badgeGood
                                : ""
                            }`}
                          >
                            {row.proposalStatus}
                          </span>
                        ) : (
                          <span className={styles.cellMute}>none</span>
                        )}
                      </td>
                      <td data-field="Outcome" className={styles.cellMono}>{row.outcome}</td>
                      <td data-field="Action" className={styles.cellActions}>
                        <Link
                          href={href(filters, { lead: row.submissionId })+"#details"}
                          className={styles.link}
                        >
                          {active ? "Editing" : "Edit"}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <aside id="details" className={styles.detail} aria-label="Lead editor">
          {!selected ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Select a lead</p>
              <p className={styles.emptyBody}>
                The editor opens here, so the list stays in view while a record
                is changed.
              </p>
            </div>
          ) : (
            <>
              <div className={styles.detailHead}>
                <div>
                  <h2 className={styles.detailTitle}>
                    {selected.email ?? selected.type}
                  </h2>
                  <p className={styles.detailMeta}>
                    {selected.type} · {displayDate(selected.createdAt)} ·{" "}
                    {selected.outcome}
                  </p>
                </div>
                {selected.due === "overdue" ? (
                  <span className={`${styles.badge} ${styles.badgeHot}`}>
                    overdue
                  </span>
                ) : null}
              </div>
              <div className={styles.detailBody}>
                <LeadEditor
                  submissionId={selected.submissionId}
                  initial={{
                    owner: selected.owner ?? "",
                    qualification: selected.qualification ?? "",
                    nextAction: selected.nextAction ?? "",
                    nextActionAt: selected.nextActionAt ?? "",
                    firstResponseAt: selected.firstResponseAt ?? "",
                    proposalStatus: selected.proposalStatus ?? "none",
                    internalNotes: selected.internalNotes ?? "",
                  }}
                />
                <p className={styles.sectionNote}>
                  Updated {timeAgo(selected.updatedAt)} ·{" "}
                  <Link
                    className={styles.link}
                    href={`/admin/inbox?id=${selected.submissionId}`}
                  >
                    Open in inbox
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
