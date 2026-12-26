import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Trail } from "@/components/Trail";
import { Portrait } from "@/components/pulse/Portrait";
import { ProjectCover } from "@/components/pulse/Poster";
import {
  bookIsExternal,
  buildFacts,
  buildLines,
  buildNeeds,
  buildPath,
  buildStrips,
} from "@/components/pulse/services4/data";
import { Services } from "@/components/pulse/services4/Services";
import { getProject } from "@/content/projects";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { serviceLines } from "@/content/services";
import { getSpecialist } from "@/content/specialists";
import { CollectionPageJsonLd, FAQPageJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = metadataFor("/services");

const copy = seoCopy["/services"];

/* Without scripts every line, answer and rung is laid out in full. */
const withoutScripts = `[data-panel],[data-more="off"]{display:block!important}[data-answer],[data-rung]{display:grid!important}[data-sticky]{transform:none!important;opacity:1!important;pointer-events:auto!important}`;

export default function ServicesPage() {
  const now = new Date();
  const lines = buildLines(now);
  const faces: Record<string, ReactNode> = Object.fromEntries(
    [...new Set(lines.flatMap((line) => line.people.map((person) => person.id)))].map((id) => [
      id,
      <Portrait key={id} person={getSpecialist(id)} sizes="56px" />,
    ]),
  );
  const covers: Record<string, ReactNode> = Object.fromEntries(
    [...new Set(lines.flatMap((line) => line.proof.map((project) => project.id)))].map((id) => [
      id,
      <ProjectCover key={id} project={getProject(id)} />,
    ]),
  );
  const faq = copy.faq ?? [];

  return (
    <>
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>
      <Services
        h1={copy.h1}
        trail={<Trail items={[{ name: "Services" }]} path="/services" />}
        lines={lines}
        needs={buildNeeds(now)}
        path={buildPath(now)}
        strips={buildStrips()}
        facts={buildFacts(now)}
        faq={faq}
        faces={faces}
        covers={covers}
        bookExternal={bookIsExternal}
      />
      <CollectionPageJsonLd
        name={copy.h1}
        description={copy.description}
        path="/services"
        items={serviceLines.map((line) => ({
          name: line.name,
          url: `${canonicalUrl("/services")}#${line.id}`,
          description: line.summary,
        }))}
      />
      {faq.length ? <FAQPageJsonLd items={faq} /> : null}
    </>
  );
}
