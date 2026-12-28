import Link from "next/link";

import { milestoneSummary } from "@/lib/platform/milestone-summary";
import { currentClient } from "@/lib/workspace/security";
import { listClientProjects } from "@/lib/platform/queries";
import { Icon } from "@/components/workspace/Icon";
import Access from "../Access";
import styles from "../workspace.module.css";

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
          <p className={styles.eyebrow}>Projects</p>
          <h1 className={styles.pageTitle}>Your projects</h1>
          <p className={styles.pageSub}>
            {projects.length
              ? `${projects.length} project${projects.length === 1 ? "" : "s"} in your workspace`
              : "Your projects will appear here when the team shares them."}
          </p>
        </div>
      </div>

      {projects.length ? (
        <ul className={styles.projectGrid}>
          {projects.map((project) => (
            <li key={project.id}>
              <Link className={styles.projectCard} href={"/workspace/projects/" + project.id}>
                <span className={styles.projectCardTop}>
                  <span className={styles.projectCardName}>{project.name}</span>
                  <span className={styles.projectCardRef}>{project.reference}</span>
                </span>
                {project.summary ? (
                  <span className={styles.projectCardSummary}>{project.summary}</span>
                ) : null}
                <span className={styles.projectCardMeta}>
                  <span className={styles.projectStage}>{STAGE_LABEL[project.stage] ?? project.stage}</span>
                  {project.nextMilestone ? <span>{project.nextMilestone}</span> : null}
                  {project.targetAt ? <span>{project.stage === "completed" || project.stage==="archived" ? "" : milestoneSummary({status:project.stage,targetAt:project.targetAt},project.timeZone).date}</span> : null}
                </span>
                <span className={styles.projectCardFlags}>
                  {project.unreadMessages ? (
                    <span className={styles.projectFlagHot}>{project.unreadMessages} unread</span>
                  ) : null}
                  {project.readyDeliverables ? (
                    <span className={styles.projectFlagHot}>
                      {project.readyDeliverables} ready to review
                    </span>
                  ) : null}
                  {project.openMilestones ? <span>{project.openMilestones} milestones remaining</span> : null}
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
          <p className={styles.emptyTitle}>No projects yet</p>
          <p className={styles.emptyBody}>
            When the studio starts work, the project appears here with its roadmap,
            updates and deliveries.
          </p>
          <a className={styles.buttonQuiet} href="/contact">
            Start a request
          </a>
        </section>
      )}
    </>
  );
}
