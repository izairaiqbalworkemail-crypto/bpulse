import "@/app/pulse-start.css";
import type { Metadata } from "next";
import { resolveOrigin } from "@/lib/intake/origin";
import { metadataFor } from "@/content/seo-copy";
import { StartPage } from "@/components/pulse/start2/StartPage";

export const metadata: Metadata = metadataFor("/start");

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** ?project=, ?person=, ?capability= and ?mission= name where the visitor came from. */
export default async function StartRoute({ searchParams }: Props) {
  return <StartPage referral={resolveOrigin(await searchParams)} />;
}
