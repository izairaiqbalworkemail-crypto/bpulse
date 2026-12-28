import Link from "next/link";

import { milestoneSummary } from "@/lib/platform/milestone-summary";
import { currentClient } from "@/lib/workspace/security";
import { listClientProjects } from "@/lib/platform/queries";
import { Icon } from "@/components/workspace/Icon";
import Access from "../Access";
import styles from "./portfolio.module.css";

export const dynamic = "force-dynamic";

const STAGE_LABEL: Record<string, string> = {
  scoping: "Scoping",
  active: "In progress",
  paused: "Paused",
  completed: "Completed",
  archived: "Closed",
};

export default async function ProjectsPage() {
  const client = await currentClient();
  if (!client) return <Access />;

  const projects = await listClientProjects(client.id);

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <p className={styles.eyebrow}>Workspace</p>
          <h1 className={styles.pageTitle}>Your projects</h1>
        </div>
        <Link href="/contact" className={styles.newRequest}>
          <Icon name="plus" />
          New request
        </Link>
      </div>

      {projects.length ? (
        <ul className={styles.projectGrid}>
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                className={styles.projectCard}
                href={"/workspace/projects/" + project.id}
              >
                <span className={styles.topLine}>
                  <span className={styles.folder}>
                    <Icon name="project" />
                  </span>
                  <span className={styles.projectCardRef}>
                    {project.reference}
                  </span>
                </span>
                <span className={styles.projectCardTop}>
                  <span className={styles.projectCardName}>{project.name}</span>
                </span>
                {project.summary ? (
                  <span className={styles.projectCardSummary}>
                    {project.summary}
                  </span>
                ) : null}
                <span className={styles.projectCardMeta}>
                  <span
                    className={styles.projectStage}
                    data-stage={project.stage}
                  >
                    {STAGE_LABEL[project.stage] ?? project.stage}
                  </span>
                  {project.nextMilestone ? (
                    <span>{project.nextMilestone}</span>
                  ) : null}
                  {project.targetAt ? (
                    <span>
                      {project.stage === "completed" ||
                      project.stage === "archived"
                        ? ""
                        : milestoneSummary(
                            {
                              status: project.stage,
                              targetAt: project.targetAt,
                            },
                            project.timeZone
                          ).date}
                    </span>
                  ) : null}
                </span>
                <span className={styles.projectCardFlags}>
                  {project.unreadMessages ? (
                    <span className={styles.projectFlagHot}>
                      {project.unreadMessages} unread
                    </span>
                  ) : null}
                  {project.readyDeliverables ? (
                    <span className={styles.projectFlagHot}>
                      {project.readyDeliverables} ready to review
                    </span>
                  ) : null}
                  {project.openMilestones ? (
                    <span>
                      {project.openMilestones}{" "}
                      {project.openMilestones === 1
                        ? "milestone"
                        : "milestones"}{" "}
                      remaining
                    </span>
                  ) : null}
                </span>
                <span className={styles.projectCardOpen}>
                  Open project
                  <Icon name="arrow" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className={styles.empty}>
          <svg
            className={styles.blueprint}
            aria-hidden="true"
            viewBox="0 0 300 230"
            fill="none"
            strokeLinejoin="round"
          >
            <path
              d="M13 134 150 61 287 134 150 207Z"
              stroke="#73bebb"
              strokeDasharray="3 4"
            />
            {[108, 78, 48].map((y, i) => (
              <g key={y} transform={`translate(150 ${y + 22})`}>
                <path
                  d="M-95 0V8L0 59 95 8V0L0 51Z"
                  fill="#14837d"
                  stroke="#a3e7d8"
                />
                <path
                  d="M-95 0 0-51 95 0 0 51Z"
                  fill={["#165353", "#348d84", "#c8f7e9"][i]}
                  stroke="#a3e7d8"
                />
              </g>
            ))}
            <path
              d="m83 70 36-19 58 31-36 19ZM130 45l20-11 57 31-20 11Z"
              stroke="#14837d"
            />
            <path
              d="M55 83v76m95-18v66m95-124v76"
              stroke="#a3e7d8"
              strokeDasharray="2 4"
            />
          </svg>
          <div>
            <h2 className={styles.emptyTitle}>No projects yet</h2>
            <p className={styles.emptyBody}>
              Once the studio shares a project with this account, you’ll find
              its roadmap, updates and deliveries here.
            </p>
            <Link className={styles.buttonQuiet} href="/workspace/requests">
              View requests <Icon name="arrow" />
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
