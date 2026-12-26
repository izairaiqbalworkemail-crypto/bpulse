import type { Metadata } from "next";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { BreadcrumbJsonLd, FAQPageJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { resolveOrigin } from "@/lib/intake/origin";
import { StartPage } from "@/components/pulse/start3/StartPage";

export const metadata: Metadata = metadataFor("/start");

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** ?project=, ?person=, ?capability= and ?mission= work as on /start. */
export default async function StartRoute({ searchParams }: Props) {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: "Start", url: canonicalUrl("/start") }]} />
      <StartPage referral={resolveOrigin(await searchParams)} />
      <FAQPageJsonLd items={seoCopy["/start"].faq ?? []} />
    </>
  );
}
