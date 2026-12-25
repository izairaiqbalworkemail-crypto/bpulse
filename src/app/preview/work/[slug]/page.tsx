import { redirect } from "next/navigation";

/** The preview became the live page. */
export default async function Preview({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  redirect(`/work/${(await params).slug}`);
}
