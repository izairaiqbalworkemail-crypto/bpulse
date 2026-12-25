import type { Metadata } from "next";
import { ContactPage } from "@/components/pulse/company4/ContactPage";
import { resolveOrigin } from "@/lib/intake/origin";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { WebPageJsonLd } from "@/lib/JsonLd";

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
