import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private report host",
  robots: { index: false, follow: false },
};

export default function ReportHostIndexPage() {
  return (
    <article className="bp-page bp-shell flex min-h-[75vh] flex-col items-start justify-center gap-7 py-24">
      <p className="bp-label">Private project report</p>
      <h1 className="bp-page-title max-w-[15ch]">
        Open the link in <em>your email.</em>
      </h1>
      <p className="bp-lede max-w-[50ch]">
        Each report has its own private address. Use the full link from the
        studio or reply to the delivery email if you need help.
      </p>
      <Link href="https://www.bpulse.dev" className="bp-link">Return to bpulse</Link>
    </article>
  );
}
