import { notFound } from "next/navigation";

import { ProjectTabs } from "@/components/workspace/ProjectTabs";
import { currentClient } from "@/lib/workspace/security";
import { accessibleEngagement, engagementReference } from "@/lib/platform/access";
import Access from "../../Access";
import styles from "../../workspace.module.css";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STAGE_LABEL: Record<string, string> = {
  scoping: "Scoping",
  active: "In progress",
  paused: "Paused",
  completed: "Completed",
  archived: "Closed",
};

/**
 * The project shell: one masthead, then the tabs, then the page.
 *
 * The access check lives here, so every child page is rendered only for a
 * client who may read the project. A project the client cannot see is a 404,
 * not an empty page.
 */
export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const engagement = await accessibleEngagement(client.id, id);
  if (!engagement) notFound();

  return (
    <div>
      <header className={styles.masthead}>
        <p className={styles.mastheadEyebrow}>
          {engagement.organizationName}
          <span className={styles.dot} aria-hidden="true" />
          {engagementReference(engagement.id)}
          <span className={styles.dot} aria-hidden="true" />
          {STAGE_LABEL[engagement.stage] ?? engagement.stage}
        </p>
        <h1 className={styles.mastheadTitle}>{engagement.name}</h1>
        {engagement.summary ? <p className={styles.mastheadLede}>{engagement.summary}</p> : null}
      </header>
      <ProjectTabs projectId={engagement.id} />
      <div className={styles.projectBody}>{children}</div>
    </div>
  );
}
