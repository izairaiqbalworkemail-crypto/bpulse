import type { NotificationKind } from "@/lib/platform/notify";

// Only events with a client email path that honours preferences.
export const emailOptions = [
  ["deliverable", "Deliveries ready for review"],
  ["update", "Development updates"],
  ["milestone", "Milestone reviews and date changes"],
  ["decision", "Published decisions"],
] as const satisfies readonly [NotificationKind, string][];
