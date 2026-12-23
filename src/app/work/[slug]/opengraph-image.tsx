import { socialCard } from "@/lib/social-card";
import { notFound } from "next/navigation";
import { projects, findProject } from "@/content/projects";
import { studyType } from "@/components/pulse/work/data";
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
  const p = findProject(slug);
  if (!p) notFound();
  return socialCard({
    title: p.name,
    label: studyType[p.kind],
    subtitle: p.scope,
    art: p.art,
  });
}
