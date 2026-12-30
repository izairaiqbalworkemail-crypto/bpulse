import { beforeEach, describe, expect, it, vi } from "vitest";
import { clientSyncQueue, submissions, workspaceClients } from "@/lib/db/schema";
import { acceptEnquiry, validateEnquiry } from "./enquiry";
import { receiptFromRow } from "./receipt";

const { insert, send, link } = vi.hoisted(() => ({
  insert: vi.fn(),
  send: vi.fn(),
  link: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    transaction: (run: (tx: unknown) => unknown) => run({ insert }),
    update: () => ({ set: () => ({ where: vi.fn() }) }),
  }),
}));
vi.mock("@/lib/email", () => ({ sendSubmissionEmail: send }));
vi.mock("@/lib/rate-limit", () => ({ checkIntakeLimit: () => "ok" }));
vi.mock("@/lib/workspace/security", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/workspace/security")>()),
  issueLink: link,
}));

const enquiry = {
  type: "project-enquiry",
  source: "vibe-code-cleanup",
  consent: true,
  requestId: "campaign-example",
  email: "founder@example.invalid",
  message: "An invoicing app",
};

describe("Vibe Code Cleanup workspace choice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    link.mockResolvedValue("workspace-link");
    send.mockResolvedValue({ studio: true, visitor: true });
    insert.mockImplementation((table) => {
      const result = { returning: () => [{ id: table === workspaceClients ? "account" : "brief" }] };
      return { values: () => ({ onConflictDoNothing: () => result, onConflictDoUpdate: () => result }) };
    });
  });

  it.each([undefined, false, true])(
    "respects workspace consent %s independently of email consent",
    async (workspaceConsent) => {
      const request = new Request("http://localhost/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...enquiry, workspaceConsent }),
      });
      const response = await acceptEnquiry(request, "contact");
      expect(response.status).toBe(200);
      expect(insert.mock.calls.map(([table]) => table)).toEqual(
        workspaceConsent ? [workspaceClients, submissions, clientSyncQueue] : [submissions]
      );
      expect(link).toHaveBeenCalledTimes(workspaceConsent ? 1 : 0);
      const [message] = send.mock.calls[0];
      expect(message.payload.workspaceConsent).toBe(workspaceConsent === true);
      expect(message.link).toBe(workspaceConsent ? "workspace-link" : undefined);
      const receipt = receiptFromRow({ id: "brief", payload: message.payload });
      expect(Boolean(receipt.emailOnly)).toBe(!workspaceConsent);
      expect(JSON.stringify(receipt)).not.toContain(enquiry.email);
    }
  );

  it("requires separate email consent and rejects ambiguous workspace choices", () => {
    expect(
      validateEnquiry("contact", { ...enquiry, consent: false, workspaceConsent: true })
    ).toBeNull();
    expect(validateEnquiry("contact", { ...enquiry, workspaceConsent: "false" })).toBeNull();
    expect(validateEnquiry("contact", { ...enquiry, source: "home" })?.payload).not.toHaveProperty(
      "workspaceConsent"
    );
  });
});

describe("Cleanup contact references", () => {
  it("stores optional http links as plain metadata", () => {
    const fields = {
      link: "https://example.org/demo",
      codeLocation: "https://example.org/org/project.git",
    };
    expect(validateEnquiry("contact", { ...enquiry, ...fields })?.payload).toMatchObject(fields);
  });

  it.each([
    "https://user:secret@example.org",
    "https://example.org/?token=demo",
    "https://example.org/#access",
    "file:///etc/example",
    "javascript:example()",
    "http://localhost",
    "https://example.org/" + "a".repeat(500),
  ])("declines unsafe or unsupported links", (value) => {
    for (const key of ["link", "codeLocation"]) {
      expect(validateEnquiry("contact", { ...enquiry, [key]: value })).toBeNull();
    }
  });
});
