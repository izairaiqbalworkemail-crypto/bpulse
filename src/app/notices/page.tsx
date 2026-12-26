import "@/app/pulse-studio.css";
import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor } from "@/content/seo-copy";
import { FAQPageJsonLd } from "@/lib/JsonLd";
import {
  ReadingBody,
  ReadingHead,
  ReadingNext,
  ReadingSection,
} from "@/components/pulse/studio/Reading";
import { notices } from "@/content/notices";
import { pageFrame } from "@/content/platform";

export const metadata: Metadata = metadataFor("/notices");

export default function NoticesPage() {
  const index = notices.map((notice) => ({
    id: notice.id,
    href: `#${notice.id}`,
    label: notice.question,
  }));

  return (
    <div className="bp-page bps">
      <FAQPageJsonLd
        items={notices.map((n) => ({
          question: n.question,
          answer: n.answer,
        }))}
      />

      <ReadingHead
        label="Notices"
        title="Questions we get asked, answered plainly."
        trail={[{ name: "Notices" }]}
        trailPath="/notices"
        lede={pageFrame.notices}
      />

      <ReadingBody index={index}>
        {notices.map((notice) => (
          <ReadingSection
            key={notice.id}
            id={notice.id}
            title={notice.question}
          >
            <p className="bps-answer">{notice.answer}</p>
          </ReadingSection>
        ))}
      </ReadingBody>

      <ReadingNext line="Still a question? Five days, or write the studio.">
        <Link href="/contact" className="bp-btn bp-btn-pulse">
          Write to the studio
          <span className="bp-btn-arrow" aria-hidden="true">
            →
          </span>
        </Link>
        <Link href="/check" className="bp-link">
          The Check
        </Link>
      </ReadingNext>
    </div>
  );
}
