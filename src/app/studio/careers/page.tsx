import { sql } from "drizzle-orm";
import { AdminBoard, Reviews } from "@/components/careers/AdminBoard";
import { Batch } from "@/components/careers/Batch";
import { getDb } from "@/lib/db";
import { staff, team } from "@/lib/careers/staff";
import { states, stageNames, date } from "@/lib/careers/records";
import s from "@/components/careers/talent.module.css";
export const dynamic = "force-dynamic";
export default async function Careers({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const user = await staff();
  if (user.reviewer)
    return (
      <div className={s.page}>
        <Reviews email={user.email} />
      </div>
    );
  const params = await searchParams;
  const param = (key: string) =>
    typeof params[key] === "string" ? params[key].slice(0, 128) : "";
  const [id, role, q, state, page, owner] = [
    "id",
    "role",
    "q",
    "state",
    "page",
    "owner",
  ].map(param);
  if (id)
    return (
      <div className={s.page}>
        <AdminBoard id={id} owner={user.owner} />
      </div>
    );
  const n = Math.min(100000, Math.max(1, parseInt(page) || 1)),
    limit = 25;
  const db = getDb(),
    like = "%" + String(q).trim().slice(0, 128) + "%";
  const [jobs, rows, counts] = await Promise.all([
    db.execute<{ id: string; title: string }>(
      sql`select id,title from roles order by title`
    ),
    db.execute<{
      id: string;
      name: string;
      assignee: string;
      title: string;
      state: string;
      gate: string;
      submitted_at: string;
      flagged: boolean;
      privacy_request: string;
    }>(sql`
 select a.id,a.name,a.assignee,r.title,a.state,a.gate,a.submitted_at,a.updated_at<now()-interval '7 days' flagged,a.privacy_request
 from applications a left join roles r on r.id=a.role_id where a.state<>'erased'
 ${role ? sql`and a.role_id=${role}` : sql``}
 ${owner ? sql`and coalesce(a.assignee,'-')=${owner}` : sql``}
 ${state === "privacy" ? sql`and a.privacy_request is not null` : state ? sql`and a.state=${state}` : sql``}
 ${q ? sql`and (a.name ilike ${like} or a.email ilike ${like} or a.id ilike ${like})` : sql``}
 order by a.submitted_at desc,a.id limit ${limit + 1} offset ${(n - 1) * limit}`),
    db.execute<{ assignee: string; total: string }>(
      sql`select coalesce(assignee,'Unassigned') assignee,count(*) total from applications where state='active' group by assignee`
    ),
  ]);
  const link = (page: number) =>
    "?" + new URLSearchParams({ role, q, state, owner, page: String(page) });
  const list = rows.slice(0, limit);
  return (
    <div className={s.page}>
      <div className={s.desk}>
        <div className={s.inline}>
          <h1>Candidates</h1>
          {user.owner && (
            <a href="/admin/jobs" className={s.text}>
              Manage roles ↗
            </a>
          )}
        </div>
        <p>
          Active applications ·{" "}
          {counts.map((r) => r.assignee + " (" + r.total + ")").join(" · ") ||
            "None"}
        </p>
        <form className={s.filters} method="get">
          <input
            name="q"
            aria-label="Search candidates"
            placeholder="Name, email or reference"
            defaultValue={q}
          />
          <select aria-label="Role" name="role" defaultValue={role}>
            <option value="">All roles</option>
            {jobs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <select name="state" aria-label="Status" defaultValue={state}>
            <option value="">All statuses</option>
            {Object.entries({
              active: "Active",
              ...states,
              privacy: "Privacy requests",
            }).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select name="owner" aria-label="Recruiter" defaultValue={owner}>
            <option value="">All owners</option>
            <option value="-">Unassigned</option>
            {team().recruiters.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <button className={s.primary}>Search</button>
        </form>
        {list.map((r) => (
          <a
            className={s.line}
            href={"?id=" + encodeURIComponent(r.id)}
            key={r.id}
          >
            <strong>
              {r.name}
              {r.privacy_request && " · Privacy request"}
            </strong>
            <span>{r.title}</span>
            <span>
              {states[r.state] || stageNames[Number(r.gate)]}
              {r.flagged && r.state === "active" && " · Over 7 days"}
            </span>
            <span>{r.assignee || "Unassigned"}</span>
            <time>{date(r.submitted_at)}</time>
          </a>
        ))}
        {!list.length && <p>No applications match this view.</p>}
        <div className={s.inline}>
          {n > 1 && (
            <a className={s.text} href={link(n - 1)}>
              ← Previous
            </a>
          )}
          Page {n}
          {rows.length > limit && (
            <a className={s.text} href={link(n + 1)}>
              Next →
            </a>
          )}
        </div>
        <Batch
          key={link(n)}
          rows={list
            .filter((r) => r.state === "active")
            .map(({ name, id }) => ({ name, id }))}
          owners={team().recruiters}
        />
      </div>
    </div>
  );
}
