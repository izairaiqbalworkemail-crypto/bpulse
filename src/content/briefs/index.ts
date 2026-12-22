import type { Brief } from "@/lib/briefs/token";

/**
 * The brief register.
 *
 * A brief is a personalised document for one prospective client. It is issued
 * by staff, reviewed by a human, and addressed by a 32-byte random token. It is
 * never indexed and never linked from the public site.
 *
 * To issue one: add an entry here with a freshly generated token
 * (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`),
 * set `status: "draft"`, have a reviewer read it, then set the reviewer and
 * `status: "approved"`. Change `expiresAt` when the matter moves on, and set
 * `status: "revoked"` to kill the link immediately.
 *
 * The entry below is a fixture. It is labelled as one and is not a real client.
 */

const FIXTURE_TOKEN =
  "3f9c1a7d2b8e4f6051c3d9a7e2b4f8c1d6a3e9b7c5f2d8a4e1b6c3f9d2a7e5b8";

export const briefs: Brief[] = [
  {
    token: FIXTURE_TOKEN,
    ref: "brief-fixture-001",
    fixture: true,
    clientName: "Sample Company (fixture)",
    title: "A recommendation, not a diagnosis",
    status: "approved",
    confidential: false,
    issuedAt: "2026-09-15",
    expiresAt: "2027-03-15",
    reviewer: "Aneeb Iqbal",
    missionSlugs: ["ship-the-last-twenty", "hold-production"],
    summary:
      "This is a sample brief, issued to show the shape of the document. The company is a fixture, the figures are illustrative, and no real client is described here.",
    requirements: [
      "A build that is finished and does not deploy.",
      "A release that depends on one person.",
      "A production environment nobody watches.",
    ],
    approach: [
      "Read the repository and the deploy path before proposing anything.",
      "Write the scope and the acceptance criteria before code.",
      "Take the last twenty percent to production, then hand over the release.",
    ],
    engineerIds: ["aneeb", "hassan"],
    preliminaryScope: [
      "One production deploy you can trigger yourself.",
      "A tested rollback.",
      "A named release owner and a written definition of done.",
    ],
    estimate: "$18,000 to $95,000",
    estimateNote:
      "The published Close band, not a quote for this matter. The number is written after a Check reads the repository.",
    nextAction:
      "Reserve a Check, or send the Read if you would rather start with a written opinion.",
  },
];

export function briefByToken(token: string): Brief | null {
  return briefs.find((brief) => brief.token === token) ?? null;
}

/** The register as staff see it. Fixtures are included and labelled. */
export function briefRegister(): Brief[] {
  return briefs;
}