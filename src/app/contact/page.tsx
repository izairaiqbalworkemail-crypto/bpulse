import type { Metadata } from "next";
import { ContactPage } from "@/components/pulse/company4/ContactPage";
import { resolveOrigin } from "@/lib/intake/origin";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = metadataFor("/contact");

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ContactRoute({ searchParams }: Props) {
  const query = await searchParams;
  const asked = typeof query.way === "string" ? query.way : "";
  const way =
    asked === "message" || asked === "email" || asked === "call"
      ? asked
      : typeof query.draft === "string"
        ? "message"
        : "call";
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: "Contact", url: canonicalUrl("/contact") }]} />
      <WebPageJsonLd
        name={seoCopy["/contact"].h1}
        description={seoCopy["/contact"].description}
        path="/contact"
        type="ContactPage"
      />
      <ContactPage referral={resolveOrigin(query)} way={way} />
    </>
  );
}
