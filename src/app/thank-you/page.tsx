import type { Metadata } from "next";

import { GoogleTag } from "@/components/analytics/GoogleTag";
import { ThankYou } from "@/components/thank-you/ThankYou";

/**
 * The post-conversion confirmation. It is deliberately not in the sitemap and
 * carries `noindex`: it is a receipt, not a page to find.
 */
export const metadata: Metadata = {
  title: "Enquiry received",
  description: "Your project enquiry is with the studio.",
  robots: { index: false, follow: false, nocache: true },
};

type Props = {
  searchParams: Promise<{ id?: string | string[] }>;
};

export default async function ThankYouPage({ searchParams }: Props) {
  const params = await searchParams;
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  return (
    <div className="bp-page">
      <GoogleTag />
      <div className="bp-shell">
        <ThankYou id={id} />
      </div>
    </div>
  );
}