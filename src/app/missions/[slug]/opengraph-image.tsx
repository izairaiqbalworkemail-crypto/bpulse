import { socialCard } from "@/lib/social-card";
import { notFound } from "next/navigation";
import { capabilities, findCapability } from "@/content/capabilities";
import { missions, missionBySlug } from "@/content/missions";
import { getProject } from "@/content/projects";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;
export function generateStaticParams() {
  return [...capabilities.map((c) => c.id), ...missions.map((m) => m.slug)].map(
    (slug) => ({ slug })
  );
}
export default async function SocialImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = findCapability(slug);
  if (c)
    return socialCard({
      title: c.need,
      label: "Engineering capabilities",
      subtitle: c.question,
      art: getProject(c.focus).art,
    });
  const m = missionBySlug(slug);
  if (!m) notFound();
  return socialCard({
    title: m.name,
    label: "Engagement",
    subtitle: m.problem,
    art: m.proof[0] ? getProject(m.proof[0]).art : "architecture",
  });
}
