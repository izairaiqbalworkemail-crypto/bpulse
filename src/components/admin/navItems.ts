import type { AdminIconName } from "./AdminIcon";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: AdminIconName;
  /** Only the exact path is active, so `/admin` does not swallow every page. */
  exact?: boolean;
  /** Which badge, when the layout has a count for it. */
  count?: "inbox" | "follow" | "conversations";
};

export const adminNav: readonly AdminNavItem[] = [
  { href: "/admin", label: "Overview", icon: "overview", exact: true },
  { href: "/admin/inbox", label: "Inbox", icon: "inbox", count: "inbox" },
  { href: "/admin/conversations", label: "Conversations", icon: "conversations", count: "conversations" },
  { href: "/admin/pipeline", label: "Pipeline", icon: "pipeline" },
  { href: "/admin/follow-ups", label: "Follow-ups", icon: "follow", count: "follow" },
  { href: "/admin/reports", label: "Reports", icon: "reports" },
  { href: "/admin/candidates", label: "Candidates", icon: "candidates" },
  { href: "/admin/jobs", label: "Jobs", icon: "jobs" },
  { href: "/admin/sync", label: "Synchronization", icon: "sync" },
  { href: "/admin/analytics", label: "Analytics", icon: "analytics" },
] as const;

/** The legacy `?view=` keys, so a bookmark or an old link still lands somewhere. */
export const legacyAdminViews: Record<string, string> = {
  inbox: "/admin/inbox",
  pipeline: "/admin/pipeline",
  "follow-up": "/admin/follow-ups",
  reports: "/admin/reports",
  candidates: "/admin/candidates",
  jobs: "/admin/jobs",
  sync: "/admin/sync",
  numbers: "/admin/analytics",
};
