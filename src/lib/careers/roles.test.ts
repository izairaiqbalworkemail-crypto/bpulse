import { afterEach, describe, expect, it, vi } from "vitest";
import { isPublicAnalyticsPath } from "@/lib/analytics/paths";
import { isDisallowed } from "@/lib/seo";
import { effectiveRole, jobPosting, rolePath, type Role } from "./roles";
import { listRoles, validatePayload } from "./store";
import { safeLink, validate } from "./intake";
import { permissions } from "./staff";
import { reportShape } from "./candidate";

const role: Role = {
  ...listRoles()[0],
  profile: {
    employment: "CONTRACTOR",
    country: "Pakistan",
    published: "2025-10-01",
  },
};
const day = "2025-11-10";
describe("recruitment publication", () => {
  it("keeps a stable route across job title changes", () => {
    expect(rolePath({ ...role, title: "Renamed" })).toBe(
      "/careers/forward-deployed-engineer"
    );
    expect(rolePath({ ...role, id: "qa-002" })).toBe("/careers/qa-engineer");
  });
  it("retains the original posting date and parses the configured monthly band", () => {
    expect(jobPosting(role, day)).toMatchObject({
      datePosted: "2025-10-01",
      baseSalary: {
        currency: "USD",
        value: { minValue: 2600, maxValue: 3600, unitText: "MONTH" },
      },
    });
  });
  it.each(["paused", "closed", "pipeline"])(
    "withholds structured data for %s jobs",
    (status) => {
      expect(jobPosting({ ...role, status }, day)).toBeNull();
    }
  );
  it("withholds structured data for missing terms, unpublished or expired roles", () => {
    for (const profile of [
      { published: "2025-12-01" },
      { closes: "2025-11-09" },
      { country: "" },
      { employment: "" },
      { published: "" },
    ]) {
      expect(
        jobPosting({ ...role, profile: { ...role.profile, ...profile } }, day)
      ).toBeNull();
    }
    expect(
      effectiveRole({ ...role, profile: { closes: day } }, day).status
    ).toBe("open");
    expect(
      effectiveRole({ ...role, profile: { closes: "2025-11-09" } }, day).status
    ).toBe("closed");
  });
});
describe("candidate privacy", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("excludes all candidate entry points from indexing and analytics", () => {
    for (const path of [
      "/careers/application",
      "/careers/status/legacy",
      "/careers/diagnostic/legacy",
      "/studio/careers",
      "/admin/candidates",
    ]) {
      expect(isDisallowed(path)).toBe(true);
      expect(isPublicAnalyticsPath(path)).toBe(false);
    }
    expect(isPublicAnalyticsPath(rolePath(role))).toBe(true);
  });
  it("requires both Studio access and explicit permissions, with separate reviewers", () => {
    vi.stubEnv(
      "STUDIO_ADMIN_ALLOWLIST",
      "staff@example.test,peer@example.test,unrelated@example.test"
    );
    vi.stubEnv("CAREERS_OWNERS", "owner@example.test");
    vi.stubEnv("CAREERS_RECRUITERS", "staff@example.test");
    vi.stubEnv("CAREERS_REVIEWERS", "peer@example.test,staff@example.test");
    expect(permissions("staff@example.test")).toMatchObject({
      owner: false,
      recruiter: true,
      reviewer: false,
    });
    expect(permissions("peer@example.test")).toMatchObject({
      owner: false,
      recruiter: false,
      reviewer: true,
    });
    for (const email of ["owner@example.test", "unrelated@example.test"])
      expect(permissions(email)).toMatchObject({
        owner: false,
        recruiter: false,
        reviewer: false,
      });
  });
  it("accepts an optional HTTPS link, rejects credentials and executable URLs", () => {
    const input = {
      name: "Example",
      email: "fixture@example.test",
      roleId: "fixture",
      detail: "I test forms.",
      link: "",
    };
    expect(validate(input)).toBeUndefined();
    expect(safeLink("https://example.test/work")).toBe(true);
    for (const link of [
      "https://me@example.test",
      "javascript:void(0)",
      "data:text/plain,example",
    ])
      expect(validate({ ...input, link })).toBeTruthy();
    expect(validate({ ...input, detail: "" })).toBeTruthy();
  });
  it("validates diagnostic structure separately from final submission requirements", () => {
    const empty = { observed: "", consequence: "", closing: "", evidence: "" };
    const draft = {
      read: "",
      whatItTakes: "",
      limits: "",
      findings: [empty, empty, empty],
    };
    expect(reportShape(draft)).toBe(true);
    expect(reportShape({ ...draft, findings: [null, empty, empty] })).toBe(
      false
    );
    expect(validatePayload(draft)).toBeTruthy();
  });
});
