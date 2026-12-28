import { notFound } from "next/navigation";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { ProjectAdminTabs } from "@/components/admin/ProjectAdminTabs";
import { getProjectAdmin } from "@/lib/platform/admin-queries";

export const dynamic = "force-dynamic";

export default async function ProjectAdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  return (
    <>
      <AdminPageHead
        eyebrow={`${project.engagement.organizationName} · ${project.engagement.visibility === "internal" ? "Internal" : "Client visible"}`}
        title={project.engagement.name}
        lede={
          project.engagement.summary ??
          "No client-facing summary yet. Add one so the client knows what this project is."
        }
      />
      <ProjectAdminTabs projectId={project.engagement.id} />
      {children}
    </>
  );
}
