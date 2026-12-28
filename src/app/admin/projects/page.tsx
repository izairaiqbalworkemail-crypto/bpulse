import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { displayDate } from "@/lib/admin/format";
import { listProjectRows } from "@/lib/platform/admin-queries";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

const STAGE_LABEL: Record<string, string> = {
  scoping: "Scoping",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  archived: "Archived",
};

export default async function ProjectsPage() {
  const projects = await listProjectRows();

  return (
    <>
      <AdminPageHead
        eyebrow="Delivery"
        title="Projects"
        lede="Every client engagement. Open a project for its updates, milestones, deliveries, documents, decisions, handbook and handover."
      />

      {projects.length ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Project</th>
                <th scope="col">Organization</th>
                <th scope="col">Stage</th>
                <th scope="col">Visibility</th>
                <th scope="col">People</th>
                <th scope="col">Updates</th>
                <th scope="col">Ready</th>
                <th scope="col">Open milestones</th>
                <th scope="col">Target</th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id}>
                  <td data-field="Project" className={styles.cellStrong}>{project.name}</td>
                  <td data-field="Organization">{project.organizationName}</td>
                  <td data-field="Stage">{STAGE_LABEL[project.stage] ?? project.stage}</td>
                  <td data-field="Visibility">
                    {project.visibility === "internal" ? (
                      <span className={styles.badgeHot}>Internal</span>
                    ) : (
                      <span className={styles.badgeGood}>Published</span>
                    )}
                  </td>
                  <td data-field="People">{project.participants}</td>
                  <td data-field="Updates">{project.updates}</td>
                  <td data-field="Ready">{project.ready ? <span className={styles.badgeHot}>{project.ready}</span> : 0}</td>
                  <td data-field="Open milestones">{project.openMilestones}</td>
                  <td data-field="Target" className={styles.cellMute}>{project.targetAt ? displayDate(project.targetAt) : "—"}</td>
                  <td data-field="Action" className={styles.cellActions}>
                    <Link className={styles.link} href={"/admin/projects/" + project.id}>
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No projects yet</p>
          <p className={styles.emptyBody}>Create one from an enquiry on the Clients page.</p>
          <Link className={styles.buttonQuiet} href="/admin/clients">
            Go to clients
          </Link>
        </div>
      )}
    </>
  );
}
