import Link from "next/link";
import { stages } from "@/components/workspace/ProjectOverview";
import { milestoneSummary } from "@/lib/platform/milestone-summary";
import type { activitySince, listClientProjects } from "@/lib/platform/queries";
import { LocalTime } from "./LocalTime";
import s from "./flow.module.css";

export function Today({
  since,
  recent,
  projects,
}: {
  since: Date | null;
  recent: Awaited<ReturnType<typeof activitySince>> | null;
  projects: Awaited<ReturnType<typeof listClientProjects>>;
}) {
  const sorted = [...projects].sort(
    (a, b) =>
      Number(!!b.risk) - Number(!!a.risk) ||
      Number(!!b.clientAction) - Number(!!a.clientAction)
  );
  const names = new Map(projects.map((p) => [p.id, p.name]));
  const root = "/workspace/projects/";
  const actions = projects.filter((p) => p.clientAction || p.readyDeliverables);
  const shown = sorted.slice(0, 5);
  return (
    <div className={s.brief}>
      <header>
        <h1>Today</h1>
        {projects.length > 1 && (
          <Link href="/workspace/projects">
            All projects ({projects.length}) →
          </Link>
        )}
      </header>
      <section aria-label="Project status" className={s.today}>
        {shown.map((p) => (
          <div className={s.health} key={p.id}>
            <div>
              <small>
                {p.organizationName} · {stages[p.stage]}
              </small>
              <h2>
                <Link href={root + p.id}>{p.name}</Link>
              </h2>
              {p.latestUpdateAt ? (
                <small>
                  Updated <LocalTime value={p.latestUpdateAt} />
                </small>
              ) : (
                <small>Awaiting the first published update</small>
              )}
            </div>
            {p.risk ? (
              <div className={s.risk}>
                <Link href={root + p.id + "/roadmap"}>
                  {p.risk.status === "blocked" ? "Blocked" : "Schedule risk"} ·{" "}
                  {p.risk.title}
                </Link>
                <p>
                  {p.risk.reason || "The studio hasn’t published a reason yet."}
                </p>
                {p.risk.recovery && <p>Recovery plan · {p.risk.recovery}</p>}
              </div>
            ) : (
              <div>
                <strong>
                  {p.totalMilestones
                    ? `${p.totalMilestones - p.openMilestones} of ${p.totalMilestones} milestones complete`
                    : "No milestones published"}
                </strong>
                {p.stage === "completed" && (
                  <p>
                    <Link href={root + p.id + "/handover"}>
                      Review handover →
                    </Link>
                  </p>
                )}
              </div>
            )}
          </div>
        ))}
      </section>
      {actions.length > 0 && (
        <section className={s.tasks}>
          <h2>Needs your attention</h2>
          {actions.slice(0, 5).map((p) => (
            <div key={p.id}>
              <strong>{p.name}</strong>
              {p.clientAction && (
                <Link href={root + p.id + "/roadmap"}>{p.clientAction} →</Link>
              )}
              {!!p.readyDeliverables && (
                <Link href={root + p.id + "/deliverables"}>
                  Review deliveries ({p.readyDeliverables}) →
                </Link>
              )}
            </div>
          ))}
          {actions.length > 5 && (
            <Link href="/workspace/projects">View all affected projects →</Link>
          )}
        </section>
      )}
      {recent && since && recent.updates.length > 0 && (
        <section className={s.updates}>
          <h2>
            Since <LocalTime value={since.toISOString()} />
          </h2>
          {recent.updates.map((u) => (
            <Link
              key={u.id}
              href={
                root +
                u.engagementId +
                "/updates#update-" +
                u.id +
                "-v" +
                u.version
              }
            >
              {u.title} · {names.get(u.engagementId)} →
            </Link>
          ))}
        </section>
      )}
      <div className={s.columns}>
        <section>
          <h2>Latest progress</h2>
          {shown.map((p) => (
            <article key={p.id}>
              {projects.length > 1 && <small>{p.name}</small>}
              <Link href={root + p.id + "/updates"}>
                {p.latestUpdateTitle || "Open project journal"} →
              </Link>
              {p.latestUpdateChanged && (
                <p>
                  {p.latestUpdateChanged.slice(0, 240)}
                  {p.latestUpdateChanged.length > 240 ? "…" : ""}
                </p>
              )}
              {p.hasDemo && (
                <Link href={root + p.id + "/updates"}>
                  View supporting evidence →
                </Link>
              )}
            </article>
          ))}
        </section>
        <section>
          <h2>Coming up</h2>
          {shown.map((p) => {
            const timing =
              p.nextStatus &&
              milestoneSummary(
                {
                  status: p.nextStatus,
                  targetAt: p.nextMilestoneAt,
                  isEstimate: p.nextEstimate,
                },
                p.timeZone
              );
            return (
              <article key={p.id}>
                {projects.length > 1 && <small>{p.name}</small>}
                {timing ? (
                  <Link href={root + p.id + "/roadmap"}>
                    {p.nextMilestone} ·{" "}
                    {[timing.label, timing.date].filter(Boolean).join(" · ")}
                  </Link>
                ) : (
                  !p.latestNext && <p>No upcoming milestone published.</p>
                )}
                {p.latestNext && <p>{p.latestNext}</p>}
              </article>
            );
          })}
        </section>
      </div>
      <footer>
        <Link href="/workspace/inbox">
          Continue conversations{" "}
          {recent?.messages ? "· " + recent.messages + " new unread" : ""} →
        </Link>
        <Link href={root + shown[0].id + "/decisions"}>
          {shown[0].name} decisions
        </Link>
        <Link href={root + shown[0].id + "/handbook"}>Project handbook</Link>
      </footer>
    </div>
  );
}
