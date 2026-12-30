import { cleanupPackages, type CleanupPackage } from "@/content/cleanup";
import { money } from "@/content/ladder";

const { audit, sprint, rescue } = cleanupPackages;
export const budgets = {
  review: "Under " + money(audit.from),
  audit: money(audit.from) + " – " + money(sprint.from - 1),
  sprint: money(sprint.from) + " – " + money(rescue.from - 1),
  rescue: money(rescue.from) + " or more",
  enterprise: "Custom enterprise scope",
};

export function recommendCleanup(input: {
  budget: keyof typeof budgets | "";
  live: boolean;
  payingOrActive: boolean;
  sensitive: boolean;
  unsure: boolean;
  definedRepair: boolean;
}): { id: CleanupPackage; reason: string } {
  if (input.budget === "enterprise") {
    return {
      id: "enterprise",
      reason: "Agree the boundaries of a custom review with the people responsible for the system.",
    };
  }
  if (input.budget === "review" || !input.budget || input.unsure) {
    return {
      id: "review",
      reason:
        "A free written opinion can narrow down what needs investigation before you commit to paid work.",
    };
  }
  if (input.live || input.payingOrActive) {
    if (input.sensitive && input.budget === "rescue") {
      return {
        id: "rescue",
        reason:
          "Access or billing issues may affect real users. We’ll confirm the risk and scope before quoting repairs.",
      };
    }
    return {
      id: "audit",
      reason:
        "Check the impact on existing users and agree what must keep working before changing a live workflow.",
    };
  }
  if (input.definedRepair && !input.sensitive && input.budget !== "audit") {
    return {
      id: "sprint",
      reason:
        "One identified problem gives us a starting point for a bounded fix and regression test. We’ll confirm the cause first.",
    };
  }
  return {
    id: "audit",
    reason: "Inspect the affected workflows and prioritize the findings before estimating repair work.",
  };
}

// Treat links as plain references. Do not dereference, resolve or preview them.
export function validCleanupLink(value: unknown) {
  if (value === undefined || value === "") return true;
  if (
    typeof value !== "string" ||
    value.length > 500 ||
    !/^https?:\/\//i.test(value) ||
    /[\s?#\\]/.test(value)
  )
    return false;
  try {
    const url = new URL(value);
    return (
      !url.username && !url.password && url.hostname.includes(".") && !url.hostname.endsWith(".local")
    );
  } catch {
    return false;
  }
}
