import { notFound } from "next/navigation";
import { JobComposer } from "@/components/admin/JobComposer";
import { getDb } from "@/lib/db";
import { sql } from "drizzle-orm";
import { staff } from "@/lib/careers/staff";
import { statuses, type Role } from "@/lib/careers/roles";
import s from "@/components/careers/talent.module.css";
export const dynamic = "force-dynamic";
export default async function Jobs() {
  if (!(await staff()).owner) notFound();
  const jobs = await getDb().execute<Role & { total: string }>(
    sql`select r.*,count(a.id) total from roles r left join applications a on a.role_id=r.id group by r.id order by r.title`
  );
  return (
    <div className={s.page}>
      <div className={s.private}>
        <p className={s.kicker}>Recruitment</p>
        <h1>Roles</h1>
        <a className={s.text} href="/studio/careers">
          Candidate desk ↗
        </a>
        <details>
          <summary>New position</summary>
          <JobComposer />
        </details>
        {jobs.map((r) => (
          <details key={r.id}>
            <summary>
              {r.title} · {statuses[r.status as keyof typeof statuses]}
            </summary>
            <a
              href={"/studio/careers?role=" + encodeURIComponent(r.id)}
              className={s.text}
            >
              {r.total} applications ↗
            </a>
            <JobComposer job={r} />
          </details>
        ))}
      </div>
    </div>
  );
}
