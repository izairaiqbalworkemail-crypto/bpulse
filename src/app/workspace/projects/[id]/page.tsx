import { notFound } from "next/navigation";
import { ProjectOverview } from "@/components/workspace/ProjectOverview";
import { currentClient } from "@/lib/workspace/security";
import { getProjectOverview } from "@/lib/platform/queries";
import Access from "../../Access";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const client = await currentClient();
  if (!client) return <Access />;
  const data = await getProjectOverview(client.id, (await params).id);
  if (!data) notFound();
  return <ProjectOverview data={data} />;
}
