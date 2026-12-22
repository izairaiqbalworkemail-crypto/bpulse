import "@/app/pulse-studio.css";
import Link from "next/link";
import {
  ReadingBody,
  ReadingHead,
  ReadingNotice,
  ReadingSection,
} from "@/components/pulse/studio/Reading";
import {
  LegalClause,
  LegalOwnerLine,
  LegalPlain,
  legalTitle,
} from "@/components/legal/legal-ui";
import { clauseNumber, legalOwner } from "@/content/documents";
import { LEGAL_FAMILY_LABEL, LEGAL_STATUS_META } from "@/content/documents/types";
import type { LegalDoc } from "@/content/documents/types";
import { DRAFT_NOTICE, isDraftDocument } from "@/lib/legal/status";

export function LegalDocumentView({ doc }: Readonly<{ doc: LegalDoc }>) {
  const status = LEGAL_STATUS_META[doc.status];
  const isDraft = isDraftDocument(doc);
  const index = [
    ...doc.sections.map((section) => ({
      id: `section-${section.number}`,
      href: `#section-${section.number}`,
      label: `${section.number}. ${section.heading}`,
    })),
    ...(doc.signatureBlocks.length > 0
      ? [{ id: "signatures", href: "#signatures", label: "Signatures" }]
      : []),
    { id: "changelog", href: "#changelog", label: "What changed" },
  ];
  const title = legalTitle(doc.name);

  return (
    <div className="bp-page bps">
      <div className="legal-chrome">
        <ReadingHead
          label={`${LEGAL_FAMILY_LABEL[doc.family]} · ${doc.reference}`}
          title={title}
          lede={doc.lead}
          long={title.length > 18}
        >
          {isDraft ? <ReadingNotice>{DRAFT_NOTICE}</ReadingNotice> : null}
          <dl className="bps-meta">
            <div className="bps-meta-item">
              <dt>Version</dt>
              <dd className="is-data">{doc.version}</dd>
            </div>
            <div className="bps-meta-item">
              <dt>Updated</dt>
              <dd className="is-data">{doc.updatedAt}</dd>
            </div>
            <div className="bps-meta-item">
              <dt>Status</dt>
              <dd>
                <span className={`bps-status${isDraft ? "" : " is-solid"}`}>{status.label}</span>
              </dd>
            </div>
            <div className="bps-meta-item">
              <dt>Owner</dt>
              <dd>
                <Link href="/team/hamza" className="bp-name">
                  {legalOwner.name}
                </Link>
              </dd>
            </div>
            <div className="bps-meta-links print:hidden">
              <a href={`/legal/${doc.slug}/pdf`} className="bps-text-link">
                PDF
              </a>
              <a href={`/legal/${doc.slug}/text`} className="bps-text-link">
                Plain text
              </a>
              <Link href="/legal" className="bps-text-link">
                The register
              </Link>
            </div>
          </dl>
        </ReadingHead>
      </div>

      <ReadingBody index={index} print>
        {doc.sections.map((section) => (
          <ReadingSection
            key={section.number}
            id={`section-${section.number}`}
            n={`Section ${section.number}`}
            title={section.heading}
          >
            <LegalPlain>{section.plainTerms}</LegalPlain>
            <ol className="bps-clauses">
              {section.clauses.map((clause, i) => {
                const number = clauseNumber(section.number, i, clause.number);
                return (
                  <LegalClause key={number} number={number}>
                    {clause.text}
                  </LegalClause>
                );
              })}
            </ol>
          </ReadingSection>
        ))}

        {doc.signatureBlocks.length > 0 ? (
          <ReadingSection id="signatures" title="Signatures" small>
            <div className="bps-sign">
              {doc.signatureBlocks.map((block) => (
                <div key={block.party}>
                  <p className="bps-sign-who">
                    For {block.party} — {block.name}
                  </p>
                  <p className="bps-sign-title">{block.title}</p>
                  <p className="bps-sign-line">Signature</p>
                  <p className="bps-sign-line">Date</p>
                </div>
              ))}
            </div>
          </ReadingSection>
        ) : null}

        <ReadingSection id="changelog" title="What changed" small>
          <ul className="bps-changes">
            {doc.changelog.map((entry) => (
              <li key={`${entry.version}-${entry.date}`} className="bps-change">
                <p className="bps-change-v">
                  {entry.version} · {entry.date}
                </p>
                <div>
                  <p className="bps-body">{entry.change}</p>
                  <p className="bps-change-why">{entry.reason}</p>
                </div>
              </li>
            ))}
          </ul>
        </ReadingSection>

        <LegalOwnerLine />
      </ReadingBody>
    </div>
  );
}
