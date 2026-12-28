import Link from "next/link";
import type { ReactNode } from "react";
import { formatDay } from "@/lib/workspace/format";
import { milestoneSummary } from "@/lib/platform/milestone-summary";
import { findSpecialist } from "@/content/specialists";
import { Portrait, initialsOf } from "@/components/pulse/Portrait";
import { ReviewHero, type OverviewData } from "./ReviewHero";
import { ProjectQuestion } from "./ProjectQuestion";
import { Icon } from "./Icon";
import s from "./overview.module.css";

export const stages: Record<string, string> = {
  scoping: "Scoping",
  active: "In progress",
  paused: "Paused",
  completed: "Completed",
  archived: "Closed",
};

export function ProjectOverview({
  data,
  home = false,
  children,
}: {
  data: OverviewData;
  home?: boolean;
  children?: ReactNode;
}) {
  const { engagement, engineers, milestones, updates, decisions } = data;
  const base = "/workspace/projects/" + engagement.id;
  const done = milestones.filter((m) => m.status === "completed").length;
  const next = ["awaiting_review", "active", "blocked", "planned"]
    .map((status) => milestones.find((m) => m.status === status))
    .find(Boolean);
  const timing = next && milestoneSummary(next, engagement.timeZone);
  const recent = updates.slice(data.deliverables.length ? 0 : 1, 3);
  return (
    <div className={s.dashboard}>
      <ReviewHero data={data} />
      <nav className={s.shortcuts} aria-label="Project shortcuts">
        <Link href={base + "/deliverables"}>
          <Icon name="delivery" />
          Deliverables
          <Icon name="chevron" />
        </Link>
        <Link href={base + "/documents"}>
          <Icon name="documents" />
          Documents ({data.documentCount})<Icon name="chevron" />
        </Link>
        <Link href={base + "/updates"}>
          <Icon name="updates" />
          Updates
          <Icon name="chevron" />
        </Link>
        <Link href={base + "/handbook"}>
          <Icon name="handbook" />
          Handbook
          <Icon name="chevron" />
        </Link>
      </nav>
      <section className={s.progress}>
        <div>
          <div className={s.progressHead}>
            <h2>Project progress</h2>
            <Link href={base + "/roadmap"}>
              Roadmap <Icon name="arrow" />
            </Link>
          </div>
          {milestones.length > 0 ? (
            <>
              <div className={s.track} aria-hidden="true">
                {milestones.map((m) => (
                  <span
                    key={m.id}
                    data-done={m.status === "completed"}
                    data-current={m.id === next?.id}
                  />
                ))}
              </div>
              <p>
                {done} of {milestones.length} milestones complete
              </p>
            </>
          ) : (
            <p>
              Your timeline will appear once the team schedules the first
              milestone.
            </p>
          )}
        </div>
        {next && timing && (
          <div className={s.current}>
            <div className={s.when}>
              <span className={timing.delayed ? s.late : undefined}>
                {timing.label}
              </span>
              {timing.date && (
                <span>
                  {timing.revised ? "Revised · " : ""}
                  {timing.date}
                </span>
              )}
            </div>
            <h3>{next.title}</h3>
            {(next.delayReason || next.recoveryPlan) && (
              <Link href={base + "/roadmap#milestone-" + next.id}>
                {next.recoveryPlan
                  ? "View recovery plan"
                  : "Why this was delayed"}
              </Link>
            )}
            {next.clientAction && <p>{next.clientAction}</p>}
          </div>
        )}
      </section>
      <div className={s.lower}>
        <div>
          {children}
          {recent.length > 0 && (
            <section className={s.block}>
              <div className={s.row}>
                <h2>Recent activity</h2>
                <Link href={base + "/updates"}>
                  All updates <Icon name="arrow" />
                </Link>
              </div>
              {recent.map((update) => (
                <Link
                  className={s.item}
                  key={update.id}
                  href={
                    base +
                    "/updates#update-" +
                    update.id +
                    "-v" +
                    update.version
                  }
                >
                  <span className={s.node}>
                    <Icon name="updates" />
                  </span>
                  <span>
                    <strong>{update.title}</strong>
                    <small>
                      {[
                        update.engineerName,
                        update.publishedAt && formatDay(update.publishedAt),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                  <Icon name="chevron" />
                </Link>
              ))}
            </section>
          )}
          {!home && decisions.length > 0 && (
            <section className={s.block}>
              <div className={s.row}>
                <h2>Latest decisions</h2>
                <Link href={base + "/decisions"}>
                  History <Icon name="arrow" />
                </Link>
              </div>
              {decisions.map((d) => (
                <Link className={s.item} href={base + "/decisions"} key={d.id}>
                  {d.decision}
                  <Icon name="chevron" />
                </Link>
              ))}
            </section>
          )}
        </div>
        <aside>
          {engineers.length > 0 && (
            <section className={s.block}>
              <div className={s.row}>
                <h2>Your team</h2>
              </div>
              {engineers.map((engineer) => {
                const person = engineer.slug && findSpecialist(engineer.slug);
                const profile =
                  person && person.name === engineer.name ? person : null;
                return (
                  <div className={s.person} key={engineer.name}>
                    {profile ? (
                      <Portrait
                        person={profile}
                        className={s.face}
                        sizes="44px"
                      />
                    ) : (
                      <span className={s.face}>
                        {initialsOf(engineer.name)}
                      </span>
                    )}
                    <div>
                      {profile ? (
                        <Link href={"/team/" + profile.id}>
                          {engineer.name} <Icon name="external" />
                        </Link>
                      ) : (
                        <strong>{engineer.name}</strong>
                      )}
                      <small>{engineer.role}</small>
                      {engineer.responsibility && (
                        <p>{engineer.responsibility}</p>
                      )}
                    </div>
                  </div>
                );
              })}
              <ProjectQuestion
                engagementId={engagement.id}
                context={engagement.name}
                label="Message the team"
              />
            </section>
          )}
          {!home && (
            <section className={s.block}>
              <div className={s.row}>
                <h2>Project brief</h2>
                <span>{engagement.reference}</span>
              </div>
              {engagement.summary &&
                (updates.length > 0 || data.deliverables.length > 0) && (
                  <p>{engagement.summary}</p>
                )}
              <Link className={s.item} href={base + "/handover"}>
                Handover checklist <Icon name="chevron" />
              </Link>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
