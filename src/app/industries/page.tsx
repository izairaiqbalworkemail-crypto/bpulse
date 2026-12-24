import type { Metadata } from "next";
import { IndustryIndex } from "@/components/pulse/discover/IndustryIndex";
import { ProseSection } from "@/components/ProseSection";
import { publishedIndustries } from "@/content/knowledge";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { CollectionPageJsonLd } from "@/lib/JsonLd";

export const metadata: Metadata = metadataFor("/industries");

/** The launch offer has an end date, so the closing band is refreshed hourly. */
export const revalidate = 3600;

export default function IndustriesPage() {
  return (
    <>
      {/* The pages listed are the ones this index links to. */}
      <CollectionPageJsonLd
        name={seoCopy["/industries"].h1}
        description={seoCopy["/industries"].description}
        path="/industries"
        items={publishedIndustries.map((industry) => ({
          name: industry.name,
          url: industry.href,
        }))}
      />
      <IndustryIndex now={new Date()} />
      <ProseSection
        id="industries-read"
        title="How to read this index"
        links={[
          { label: "See what we build", href: "/services" },
          { label: "Read a codebase before you rebuild it", href: "/check" },
        ]}
      >
        <p>
          Each industry page collects the engineering problems that recur in that
          field and the project pages that describe an answer to each. The problems
          are the useful part: a rule change that needs no release, a record that
          must never be read across a tenant boundary, a job that must survive a
          restart.
        </p>
        <p>
          The pages are organised by problem, not by sector marketing. A fintech
          team and a healthcare team often share the same underlying problem: a
          permission model that has to be provable, and a release path that does
          not depend on one person remembering a step.
        </p>
        <p>
          Most entries in the work library are engineering studies. A study
          describes how a kind of product is engineered. It is not a statement
          that the studio built that product for the company named, and the page
          says which is which.
        </p>
      </ProseSection>
      <ProseSection
        id="industries-common"
        title="What the industries have in common"
        links={[{ label: "Talk to the studio", href: "/contact" }]}
      >
        <p>
          Three things decide whether a product in a regulated field ships: who
          can see what, what happens when a release breaks, and whether the
          business can change a rule without a release. Those are engineering
          problems before they are sector problems.
        </p>
        <p>
          If you are not sure which page fits, start with the problem rather than
          the industry. The services hub organises the work the same way.
        </p>
      </ProseSection>
    </>
  );
}
