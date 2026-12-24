import "@/app/pulse-people.css";
import { metadataFor } from "@/content/seo-copy";
import { EnquiryIndex } from "@/components/pulse/people/EnquiryIndex";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { brand } from "@/config/brand";
export const metadata = metadataFor("/direct");
export default function DirectPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[{ name: "Direct", url: brand.url + "/direct" }]}
      />
      <EnquiryIndex />
    </>
  );
}
