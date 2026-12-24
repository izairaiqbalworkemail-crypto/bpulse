import { capabilityCard, missionCard } from "@/lib/social-card";
import { notFound } from "next/navigation";
import { capabilities, findCapability } from "@/content/capabilities";
import { missions, missionBySlug } from "@/content/missions";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return [...capabilities.map((c) => c.id), ...missions.map((m) => m.slug)].map(
    (slug) => ({ slug }),
  );
}

export default async function SocialImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const capability = findCapability(slug);
  if (capability) return capabilityCard(capability);
  const mission = missionBySlug(slug);
  if (!mission) notFound();
  return missionCard(mission);
}
