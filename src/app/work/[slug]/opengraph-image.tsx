import { projectCard } from "@/lib/social-card";
import { findProject, projects } from "@/content/projects";
import { notFound } from "next/navigation";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => p.id).map((slug) => ({ slug }));
}

export default async function SocialImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = findProject(slug);
  if (!project) notFound();
  return projectCard(project);
}
