import { money } from "./ladder";

// Cleanup scopes are distinct from the studio's general project ladder.
// Starting amounts are in USD. No estimate or package selection creates an order.
export const cleanupPackages = {
  review: {
    name: "Initial Review",
    from: 0,
    body: "Tell us what’s wrong. An engineer replies with a first opinion based on your note and any public links you share.",
  },
  audit: {
    name: "Code Health Audit",
    from: 750,
    body: "We inspect the code behind the parts you’re concerned about. You get a list of findings and a repair plan.",
  },
  sprint: {
    name: "Cleanup Sprint",
    from: 3500,
    body: "We fix the bugs you choose, remove code we’ve confirmed is unused and add tests for the affected features.",
  },
  rescue: {
    name: "Production Rescue",
    from: 5500,
    body: "For a live app. We fix the agreed security, speed or stability issues and rehearse the release and rollback with you.",
  },
  enterprise: {
    name: "Enterprise Remediation",
    from: null,
    body: "For larger systems or restricted access. We plan the repairs with your engineering and security leads.",
  },
} as const;

export type CleanupPackage = keyof typeof cleanupPackages;

export function cleanupPrice(id: CleanupPackage) {
  const { from } = cleanupPackages[id];
  return from === null ? "Custom scope" : from === 0 ? "Free" : "From " + money(from);
}
