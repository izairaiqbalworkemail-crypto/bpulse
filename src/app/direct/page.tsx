import "@/app/pulse-people.css";
import { buildMetadata } from "@/lib/seo";
import { EnquiryIndex } from "@/components/pulse/people/EnquiryIndex";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { brand } from "@/config/brand";
export const metadata = buildMetadata({
  title: "Specialist enquiries",
  description:
    "Find a professional by expertise and write a brief for the studio to review.",
  path: "/direct",
});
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
