import { redirect } from "next/navigation";

/** The preview became the live page. */
export default async function ProfilePreview({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  redirect(`/team/${(await params).slug}`);
}
