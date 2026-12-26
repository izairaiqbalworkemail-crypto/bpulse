import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  collectReviewNotes,
  LEGAL_PUBLISH_STATUS,
  legalDocuments,
} from "@/content/documents";
import { LEGAL_STATUS_META } from "@/content/documents/types";
import { transferPage } from "@/content/legal/data";
import { vendorNames } from "@/content/legal/vendors";
import { renderPlainText } from "@/lib/legal/plain";

const pdfSource = readFileSync(
  path.join(process.cwd(), "src/lib/legal/pdf.tsx"),
  "utf8",
);

describe("legal register", () => {
  it("never overclaims a legal status the register has not earned", () => {
    // The register ships as `draft` until counsel review lands. Asserting
    // `current` here asserted a legal fact the company cannot yet make.
    for (const doc of legalDocuments) {
      expect(doc.status).toBe(LEGAL_PUBLISH_STATUS);
      expect(doc.status).not.toBe("active");
      expect(doc.status).not.toBe("signed");
    }
  });

  it("never claims a solicitor review", () => {
    const blob = legalDocuments
      .flatMap((doc) => [
        doc.lead,
        doc.reviewNote ?? "",
        ...doc.sections.flatMap((section) => [
          section.plainTerms,
          ...section.clauses.map((clause) => clause.text),
        ]),
      ])
      .join(" ");
    expect(blob).not.toMatch(/reviewed by (a |our )?solicitor/i);
    expect(blob).not.toMatch(/legal advice/i);
  });

  it("names the live vendors and no others", () => {
    expect(vendorNames).toEqual(["Vercel", "Neon", "Upstash", "Resend", "Google", "Umami", "Cloudflare"]);
    const sub = legalDocuments.find((doc) => doc.slug === "sub-processors");
    expect(sub?.status).toBe(LEGAL_PUBLISH_STATUS);
    const text = sub?.sections.map((section) => section.clauses.map((c) => c.text).join(" ")).join(" ");
    for (const name of vendorNames) {
      expect(text).toContain(name);
    }
  });

  it("states the Pakistan position and the SCC route on /legal/data", () => {
    const joined = [
      transferPage.pakistan.clauses.join(" "),
      transferPage.scc.clauses.join(" "),
      transferPage.uk.clauses.join(" "),
      transferPage.tia.clauses.join(" "),
    ].join(" ");
    expect(joined).toMatch(/no enacted general data protection law/i);
    expect(joined).toMatch(/2021\/914/);
    expect(joined).toMatch(/Module Two/);
    expect(joined).toMatch(/Transfer Impact Assessment/);
    expect(joined).toMatch(/UK International Data Transfer Addendum/);
  });

  it("gates the draft watermark on the document status, and keeps gold and plain-language out of the PDF", () => {
    expect(pdfSource).not.toMatch(/#f2c230/i);
    expect(pdfSource).not.toMatch(/SIGNAL/);
    expect(pdfSource).not.toMatch(/plainTerms/);
    // The watermark is real, but it may only render behind the draft check: a
    // document that is not a draft must never carry a draft mark.
    expect(pdfSource).toMatch(/isDraft\s*\?[\s\S]{0,160}DRAFT/);
  });

  it("omits plain-language summaries from plain text", () => {
    const nda = legalDocuments.find((doc) => doc.slug === "mutual-nda");
    expect(nda).toBeTruthy();
    const text = renderPlainText(nda!);
    expect(text).toMatch(`Status: ${LEGAL_STATUS_META[nda!.status].label}`);
    expect(text).not.toMatch(/DRAFT/);
    expect(text).not.toMatch(/In plain terms:/);
  });

  it("collects review notes for counsel", () => {
    const notes = collectReviewNotes();
    expect(notes.length).toBeGreaterThan(8);
    expect(notes.some((row) => row.slug === "data-processing-agreement")).toBe(
      true,
    );
  });
});
