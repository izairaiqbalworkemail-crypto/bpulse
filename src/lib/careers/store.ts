type Role = {
  id: string;
  title: string;
  pod: string;
  status: "open" | "pipeline" | "closed";
  location: string;
  band: string;
  summary: string;
};

type Finding = {
  observed: string;
  consequence: string;
  closing: string;
  evidence: string;
};

type DiagnosticPayload = {
  read: string;
  findings: Finding[];
  whatItTakes: string;
  limits: string;
};

const roles: Role[] = [
  {
    id: "fd-001",
    title: "Forward-Deployed Engineer",
    pod: "Delivery",
    status: "open",
    location: "Remote (PK timezone overlap)",
    band: "$2,600-$3,600 / month",
    summary: "Client-facing delivery work after Gate 4 only.",
  },
  {
    id: "qa-002",
    title: "QA Engineer",
    pod: "Delivery",
    status: "pipeline",
    location: "Remote",
    band: "$1,800-$2,400 / month",
    summary: "Pipeline role; hiring expected, applications not opened yet.",
  },
];
export function listRoles() {
  return roles.map((item) => ({ ...item }));
}

export function validatePayload(payload: DiagnosticPayload) {
  if (payload.read.trim().length < 80) {
    return "Initial read must be at least 80 characters.";
  }
  if (payload.findings.length < 3 || payload.findings.length > 5) {
    return "Diagnostic must include 3-5 findings.";
  }
  for (const finding of payload.findings) {
    if (
      finding.observed.trim().length < 30 ||
      finding.consequence.trim().length < 30 ||
      finding.closing.trim().length < 20 ||
      finding.evidence.trim().length < 10
    ) {
      return "Each finding must include observed, consequence, closing, and evidence with minimum detail.";
    }
  }
  if (payload.whatItTakes.trim().length < 40) {
    return "What-it-takes section must be at least 40 characters.";
  }
  if (payload.limits.trim().length < 20) {
    return "At least one explicit limit is required.";
  }
  return null;
}

export const diagnosticRubric = [
  {
    key: "specificity",
    label: "Specificity",
    looksLike: "Findings name concrete files, logs, and behaviors.",
  },
  {
    key: "prioritisation",
    label: "Prioritisation",
    looksLike: "Ordering tracks launch blockers before secondary risks.",
  },
  {
    key: "evidence",
    label: "Evidence",
    looksLike: "Each claim maps to observable repo or log evidence.",
  },
  {
    key: "limits",
    label: "Limits",
    looksLike: "States unknowns explicitly and avoids false certainty.",
  },
  {
    key: "estimation",
    label: "Estimation",
    looksLike: "Scope and duration survive engineering scrutiny.",
  },
  {
    key: "writing",
    label: "Writing",
    looksLike: "A non-technical founder can act on it immediately.",
  },
] as const;

export const diagnosticScenarios = {
  atlas: {
    company: "Atlas Billing",
    brief:
      "Atlas is two weeks from launch. Sign-ups spike in pilot, the queue worker dies under load, and nobody trusts the reset flow.",
    tree: [
      "app/routes/invite.ts",
      "app/routes/reset.ts",
      "app/auth/session.ts",
      "app/config/env.ts",
      "migrations/014_backfill_tokens.sql",
      "workers/mail.worker.ts",
    ],
    keyFiles: {
      "app/routes/invite.ts":
        "export async function postInvite(req) { /* no limiter */ return sendInvite(req.body.email); }",
      "migrations/014_backfill_tokens.sql":
        "update users set reset_token = gen_random_uuid(); -- rerun duplicates",
      "app/config/env.ts":
        "if (!process.env.PROD_API_KEY) throw new Error('missing PROD_API_KEY');",
    },
    buildLog: [
      "[build] migration 014_backfill_tokens.sql failed: duplicate key value violates unique constraint",
      "[build] command failed with exit code 1",
    ],
    runtimeLog: [
      "[runtime] worker boot failed: missing PROD_API_KEY",
      "[runtime] invite endpoint p95 4.8s, 300 req/min with no limiter",
      "[runtime] auth trace ambiguous around reset token invalidation",
    ],
  },
  marlow: {
    company: "Marlow Clinic",
    brief:
      "Patient intake app with flaky deploy and unreadable auth callbacks.",
    tree: [],
    keyFiles: {},
    buildLog: [],
    runtimeLog: [],
  },
  oxide: {
    company: "Oxide Payroll",
    brief:
      "Payroll edge cases crash end-of-month close and alerting is missing.",
    tree: [],
    keyFiles: {},
    buildLog: [],
    runtimeLog: [],
  },
} as const;

export type DiagnosticPayloadInput = DiagnosticPayload;
export type RoleInput = Role;
