import { cleanupTools } from "@/content/cleanup-tools";

export const tools = [
  ...cleanupTools,
  {
    name: "Another tool",
    src: "",
    check: "Document how to start the app from a clean copy, including which settings it needs.",
  },
];

export const findings = [
  {
    id: "SEC-01",
    severity: "Blocker",
    title: "Exports cross account boundaries",
    evidence:
      "A test export for account A included an invoice belonging to B. The list view hid it, but the export query omitted the account filter.",
    action: "Derive account scope from the signed-in session and enforce it in the export query.",
    test: "Seed one invoice for each account. Each CSV should include only its own invoice.",
  },
  {
    id: "PERF-02",
    severity: "High",
    title: "Large exports run out of memory",
    evidence:
      "The staging worker stopped during a 50,000-row fixture export. It loaded every row before writing the file.",
    action: "Stream ordered batches using a stable cursor and the same account scope.",
    test: "Repeat the fixture under the same memory limit. Compare row counts and check for missing or repeated IDs.",
  },
  {
    id: "OPS-03",
    severity: "Medium",
    title: "A failed job goes unnoticed",
    evidence: "The worker recorded a failed export, but the team received no alert.",
    action:
      "Notify the release owner on a terminal failure. Include the job reference without invoice contents.",
    test: "Stop a staging worker. Check the alert reaches the owner and links to a retry procedure.",
  },
];
export const reportText = [
  "bpulse / Engineering findings / ENG-024 / Illustrative",
  "Invoice exports · Staging · Revision 8fa12c4 · Synthetic accounts",
  "Repair. Hold release until the access check passes.",
  ...findings.map((f) =>
    [
      f.id + " · " + f.severity + " · " + f.title,
      "Evidence — " + f.evidence,
      "Fix — " + f.action,
      "Verify — " + f.test,
    ].join("\n")
  ),
  "Scope excludes live data, billing and third-party services.",
].join("\n\n");
