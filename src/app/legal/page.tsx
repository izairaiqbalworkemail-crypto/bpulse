import "@/app/pulse-studio.css";
import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor } from "@/content/seo-copy";
import {
  ReadingBody,
  ReadingHead,
  ReadingNotice,
  ReadingSection,
} from "@/components/pulse/studio/Reading";
import { LegalOwnerLine, legalTitle } from "@/components/legal/legal-ui";
import { ProseSection } from "@/components/ProseSection";
import {
  publicDocuments,
  contractSet,
  documentsByFamily,
  LEGAL_PUBLISH_STATUS,
  legalDocuments,
  legalOwner,
} from "@/content/documents";
import {
  LEGAL_FAMILY_LABEL,
  LEGAL_STATUS_META,
} from "@/content/documents/types";
import type { LegalStatus } from "@/content/documents/types";
import { pageFrame } from "@/content/platform";
import { DRAFT_NOTICE } from "@/lib/legal/status";

export const metadata: Metadata = metadataFor("/legal");

const registerOrder = ["public"] as const;

const solid = new Set<LegalStatus>([
  "current",
  "active",
  "signed",
  "awaiting-signature",
]);
const quiet = new Set<LegalStatus>(["draft", "superseded", "not-reached"]);

function statusClass(status: LegalStatus) {
  return `bps-status${solid.has(status) ? " is-solid" : ""}${quiet.has(status) ? " is-quiet" : ""}`;
}

export default function LegalIndexPage() {
  if (!publicDocuments.length)
    return (
      <div className="bp-page bps">
        <ReadingHead
          label="Legal & compliance"
          title="Agreements and privacy"
          trail={[{ name: "Legal" }]}
          trailPath="/legal"
          lede="The studio’s document templates are under review. Contact us to request terms for your project or ask a question about your data."
        />
        <section className="bp-shell bpd-legal">
          <h2 className="bp-display">How can we help?</h2>
          <Link className="bp-link" href="/legal/data">
            Data handling and transfers
          </Link>
          <Link className="bp-link" href="/security">
            Security and disclosure
          </Link>
          <Link className="bp-link" href="/contact">
            Request terms or ask about privacy
          </Link>
          <LegalOwnerLine />
        </section>
        <ProseSection
          id="legal-read"
          title="What this register covers"
          links={[
            { label: "Data handling and transfers", href: "/legal/data" },
            { label: "Security and disclosure", href: "/security" },
          ]}
        >
          <p>
            The register holds the documents that govern a project: the master
            agreement, the data processing terms, and the statement of work that
            fixes the scope and the price. A document is in force only when its
            status says so. A draft is a draft, and the page says so.
          </p>
          <p>
            Where personal data is involved, the contract adds a data processing
            agreement and, for clients in the EU and the UK, Standard Contractual
            Clauses. The transfers page sets out where data lives and what leaves
            Pakistan.
          </p>
          <p>
            If you need terms for a project, or you are reviewing this site as a
            buyer, write to us and we will send the current versions. Nothing on
            this page is legal advice.
          </p>
        </ProseSection>
      </div>
    );
  const byFamily = documentsByFamily();
  const families = registerOrder.filter(
    (family) => byFamily[family].length > 0
  );
  const index = [
    ...families.map((family) => ({
      id: `family-${family}`,
      href: `#family-${family}`,
      label: LEGAL_FAMILY_LABEL[family],
    })),
    {
      id: "signed-set",
      href: "#signed-set",
      label: "What we sign with every client",
    },
    { id: "transfers", href: "#transfers", label: "Transfers" },
  ];

  return (
    <div className="bp-page bps">
      <ReadingHead
        label="Legal & compliance"
        title="The register."
        trail={[{ name: "Legal" }]}
        trailPath="/legal"
        lede={
          <>
            {pageFrame.legal} Owned by{" "}
            <Link href="/team/hamza">{legalOwner.name}</Link>.
          </>
        }
      >
        {LEGAL_PUBLISH_STATUS === "draft" ? (
          <ReadingNotice more="Draft means legal counsel has not signed off yet. Text may change, and no document on this register is in force until review is recorded in LEGAL-REVIEW.md.">
            {DRAFT_NOTICE}
          </ReadingNotice>
        ) : null}
      </ReadingHead>

      <ReadingBody index={index}>
        {families.map((family) => (
          <ReadingSection
            key={family}
            id={`family-${family}`}
            n={`${byFamily[family].length} ${byFamily[family].length === 1 ? "document" : "documents"}`}
            title={LEGAL_FAMILY_LABEL[family]}
          >
            <div
              className="bps-reg"
              role="table"
              aria-label={LEGAL_FAMILY_LABEL[family]}
            >
              <div className="bps-reg-row bps-reg-head" role="row">
                <span role="columnheader">Document</span>
                <span role="columnheader">Version</span>
                <span role="columnheader">Updated</span>
                <span role="columnheader">Status</span>
              </div>
              {byFamily[family]
                .filter((d) => publicDocuments.includes(d))
                .map((doc) => (
                  <div key={doc.slug} className="bps-reg-row" role="row">
                    <span className="bps-reg-doc" role="rowheader">
                      <Link href={`/legal/${doc.slug}`}>
                        {legalTitle(doc.name)}
                      </Link>
                    </span>
                    <span className="bps-reg-data" role="cell">
                      {doc.version}
                    </span>
                    <span className="bps-reg-data" role="cell">
                      {doc.updatedAt}
                    </span>
                    <span className="bps-reg-status" role="cell">
                      <span className={statusClass(doc.status)}>
                        {LEGAL_STATUS_META[doc.status].label}
                      </span>
                    </span>
                  </div>
                ))}
            </div>
          </ReadingSection>
        ))}

        <ReadingSection
          id="signed-set"
          title="What we sign with every client"
          small
        >
          <p className="bps-big-line">
            {contractSet.map((item) => item.name).join(" · ")}
          </p>
          <p className="bps-body bps-body-soft">
            A DPA and the SCC cover where personal data is involved.
          </p>
          <p className="bps-body">
            <Link href="/demo/documents">See them in the sample</Link>
          </p>
        </ReadingSection>

        <ReadingSection id="transfers" title="Transfers" small>
          <p className="bps-big-line">
            Where data lives, what leaves Pakistan, and the SCC route for EU and
            UK clients.
          </p>
          <p className="bps-body bps-body-soft">
            <Link href="/legal/data">/legal/data</Link>. {legalDocuments.length}{" "}
            documents on this register.
          </p>
        </ReadingSection>

        <LegalOwnerLine />
      </ReadingBody>
    </div>
  );
}
