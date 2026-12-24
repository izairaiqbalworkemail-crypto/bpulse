import { personCard } from "@/lib/social-card";
import { findSpecialist, specialists } from "@/content/specialists";
import { notFound } from "next/navigation";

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
  const person = findSpecialist(slug);
  if (!person) notFound();
  return personCard(person);
}
