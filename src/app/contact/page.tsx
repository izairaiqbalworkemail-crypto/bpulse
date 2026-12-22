import "@/app/pulse-contact.css";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { ProjectNote } from "@/components/pulse/contact/ProjectNote";
import { stages, timings } from "@/components/start/builder-logic";
import { brand } from "@/config/brand";
import { addressLine } from "@/config/site";
import { aboutWhere } from "@/content/about";
import { BUDGET_BANDS } from "@/content/budgets";
import { pageFrame } from "@/content/platform";
import { getSpecialist } from "@/content/specialists";

export const metadata: Metadata = buildMetadata({
  title: "Contact",
  description: pageFrame.contact,
  path: "/contact",
});

export default function ContactPage() {
  const utc = aboutWhere.find((row) => row.fact.startsWith("UTC"));

  return (
    <div className="bp-page bpk">
      <div className="bp-shell">
        <ProjectNote
          reader={getSpecialist("aneeb")}
          email={brand.contact.email}
          legalName={brand.legalName}
          address={addressLine}
          offset={utc?.fact ?? "UTC+5"}
          offsetNote={utc?.note ?? "Lahore time"}
          stages={stages.map((stage) => stage.label)}
          timings={timings}
          budgets={BUDGET_BANDS}
        />
      </div>
    </div>
  );
}
