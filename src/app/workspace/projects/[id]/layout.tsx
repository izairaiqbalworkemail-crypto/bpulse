import { notFound } from "next/navigation";

import { ProjectBreadcrumb } from "@/components/workspace/ProjectBreadcrumb";
import { currentClient } from "@/lib/workspace/security";
import { accessibleEngagement } from "@/lib/platform/access";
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
 * The project shell: shared navigation and a breadcrumb.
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
      <ProjectBreadcrumb projectId={id} name={engagement.name} stage={STAGE_LABEL[engagement.stage] ?? engagement.stage} />
      <div className={styles.projectBody}>{children}</div>
    </div>
  );
}
