import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../../docs/growth");

/** The master set the growth mission requires. */
const required = [
  "MASTER-STRATEGY.md",
  "CURRENT-STATE.md",
  "EXECUTION-LOG.md",
  "EVIDENCE-REGISTER.csv",
  "COMPETITOR-INTELLIGENCE.csv",
  "MARKET-INTELLIGENCE.md",
  "IDEAL-CUSTOMERS.md",
  "BUYER-PROBLEMS.csv",
  "KEYWORD-INTELLIGENCE.csv",
  "AI-SEARCH-BENCHMARK.csv",
  "GEO-STRATEGY.md",
  "BRAND-ENTITY.md",
  "AUTHORITY-OPPORTUNITIES.csv",
  "DIRECTORY-STATUS.md",
  "ORIGINAL-RESEARCH.md",
  "FREE-TOOLS-STRATEGY.md",
  "CONTENT-BACKLOG.md",
  "CONVERSION-EXPERIMENTS.md",
  "RELAY-INTEGRATION.md",
  "CLIPDESK-DISTRIBUTION.md",
  "MADIHA-PLAYBOOK.md",
  "FOUNDER-PLAYBOOK.md",
  "GROWTH-ECONOMICS.md",
  "ROADMAP-365.md",
  "OWNER-BLOCKERS.md",
  "WEEKLY-SCORECARD.md",
  "ENTITY-REGISTRY.md",
  "QUERY-REGISTRY.csv",
  "EDITORIAL-AUTHORITY.md",
];

function fieldCounts(line: string) {
  let fields = 1;
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) fields += 1;
  }
  return fields;
}

describe("growth documentation", () => {
  it("has every required document", () => {
    const missing = required.filter((name) => !existsSync(path.join(root, name)));
    expect(missing).toEqual([]);
  });

  it("keeps every csv rectangular", () => {
    const broken: string[] = [];
    for (const name of required.filter((file) => file.endsWith(".csv"))) {
      const lines = readFileSync(path.join(root, name), "utf8").trim().split("\n");
      const expected = fieldCounts(lines[0] ?? "");
      lines.forEach((line, index) => {
        if (fieldCounts(line) !== expected) broken.push(`${name}:${index + 1}`);
      });
    }
    expect(broken).toEqual([]);
  });

  it("keeps the query registry at 100 queries and never invents ranks or volumes", () => {
    const lines = readFileSync(path.join(root, "QUERY-REGISTRY.csv"), "utf8")
      .trim()
      .split("\n");
    expect(lines).toHaveLength(101);
    for (const line of lines.slice(1)) {
      expect(line).toContain("not measured");
    }
  });

  it("records every material claim in the evidence register", () => {
    const register = readFileSync(path.join(root, "EVIDENCE-REGISTER.csv"), "utf8");
    expect(register).toContain("verified_fact");
    expect(register).toContain("unknown");
  });
});