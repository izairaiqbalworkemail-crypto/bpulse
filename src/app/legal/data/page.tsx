import "@/app/pulse-studio.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import {
  ReadingBody,
  ReadingHead,
  ReadingSection,
} from "@/components/pulse/studio/Reading";
import {
  LegalClause,
  LegalOwnerLine,
  LegalPlain,
} from "@/components/legal/legal-ui";
import { transferPage } from "@/content/legal/data";
import { legalOwner } from "@/content/documents";
import { pageFrame } from "@/content/platform";

export const metadata: Metadata = buildMetadata({
  title: "Where data goes",
  description: pageFrame.legalData,
  path: "/legal/data",
});

const index = [
  { id: "pakistan", href: "#pakistan", label: transferPage.pakistan.heading },
  { id: "architecture", href: "#architecture", label: transferPage.architecture.heading },
  { id: "scc", href: "#scc", label: transferPage.scc.heading },
  { id: "uk", href: "#uk", label: transferPage.uk.heading },
  { id: "tia", href: "#tia", label: transferPage.tia.heading },
  { id: "measures", href: "#measures", label: transferPage.measures.heading },
  { id: "access", href: "#access", label: transferPage.access.heading },
  { id: "vendors", href: "#vendors", label: "Where data lives" },
] as const;

function Block({
  id,
  heading,
  plain,
  clauses,
}: Readonly<{
  id: string;
  heading: string;
  plain: string;
  clauses: readonly string[];
}>) {
  return (
    <ReadingSection id={id} title={heading}>
      <LegalPlain>{plain}</LegalPlain>
      <ol className="bps-clauses">
        {clauses.map((line, i) => (
          <LegalClause key={line} number={String(i + 1).padStart(2, "0")}>
            {line}
          </LegalClause>
        ))}
      </ol>
    </ReadingSection>
  );
}

const blocks = ["pakistan", "architecture", "scc", "uk", "tia"] as const;

export default function LegalDataPage() {
  return (
    <div className="bp-page bps">
      <ReadingHead
        label="Legal · transfers"
        title={transferPage.title}
        lede={
          <>
            {transferPage.dek} Owned by <Link href="/team/hamza">{legalOwner.name}</Link>.
          </>
        }
      />

      <ReadingBody index={index}>
        {blocks.map((key) => (
          <Block
            key={key}
            id={key}
            heading={transferPage[key].heading}
            plain={transferPage[key].plain}
            clauses={transferPage[key].clauses}
          />
        ))}

        <ReadingSection id="measures" title={transferPage.measures.heading}>
          <LegalPlain>{transferPage.measures.plain}</LegalPlain>
          {(
            [
              ["In place", transferPage.measures.inPlace],
              ["Not claimed", transferPage.measures.notClaimed],
              ["Intended", transferPage.measures.intended],
            ] as const
          ).map(([label, lines]) => (
            <div key={label}>
              <p className="bp-label bps-sublabel">{label}</p>
              <ul className="bps-lines">
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </ReadingSection>

        <Block
          id="access"
         
          heading={transferPage.access.heading}
          plain={transferPage.access.plain}
          clauses={transferPage.access.clauses}
        />

        <ReadingSection id="vendors" title="Where data lives">
          <div className="bps-table-wrap">
            <table className="bps-table">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Role</th>
                  <th>Region</th>
                </tr>
              </thead>
              <tbody>
                {transferPage.vendors.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td>{row.role}</td>
                    <td>{row.region}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="bps-body bps-body-soft" >
            Full list: <Link href="/legal/sub-processors">/legal/sub-processors</Link>. SCC cover:{" "}
            <Link href="/legal/standard-contractual-clauses">
              /legal/standard-contractual-clauses
            </Link>
            .
          </p>
        </ReadingSection>

        <LegalOwnerLine />
      </ReadingBody>
    </div>
  );
}
