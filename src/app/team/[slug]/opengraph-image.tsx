import { socialCard } from "@/lib/social-card";
import { notFound } from "next/navigation";
import {
  specialists,
  findSpecialist,
  affiliationOf,
} from "@/content/specialists";
import { initialsOf, portraitSource } from "@/components/pulse/Portrait";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;
export function generateStaticParams() {
  return specialists.map((p) => p.id).map((slug) => ({ slug }));
}
export default async function SocialImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = findSpecialist(slug);
  if (!p) notFound();
  return socialCard({
    title: p.name,
    label: affiliationOf(p),
    subtitle: p.role,
    photo: portraitSource(p),
    initials: initialsOf(p.name),
  });
}
