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

export type AdminNavGroup = { label: string; items: readonly AdminNavItem[] };

/**
 * The operations navigation, grouped.
 *
 * Four groups, each with a handful of items, so no single list of twenty
 * equally important links. Project-scoped work lives in tabs inside
 * `/admin/projects/[id]`, not here.
 */
export const adminNavGroups: readonly AdminNavGroup[] = [
  {
    label: "Work",
    items: [
      { href: "/admin", label: "Overview", icon: "overview", exact: true },
      { href: "/admin/inbox", label: "Inbox", icon: "inbox", count: "inbox" },
      { href: "/admin/conversations", label: "Conversations", icon: "conversations", count: "conversations" },
      { href: "/admin/follow-ups", label: "Follow-ups", icon: "follow", count: "follow" },
      { href: "/admin/pipeline", label: "Pipeline", icon: "pipeline" },
    ],
  },
  {
    label: "Delivery",
    items: [
      { href: "/admin/clients", label: "Clients", icon: "clients" },
      { href: "/admin/projects", label: "Projects", icon: "projects" },
      { href: "/admin/updates", label: "Updates", icon: "updates" },
      { href: "/admin/deliverables", label: "Deliverables", icon: "deliverables" },
      { href: "/admin/reports", label: "Reports", icon: "reports" },
    ],
  },
  {
    label: "Growth",
    items: [
      { href: "/admin/analytics", label: "Analytics", icon: "analytics" },
      { href: "/admin/candidates", label: "Candidates", icon: "candidates" },
      { href: "/admin/jobs", label: "Jobs", icon: "jobs" },
    ],
  },
  {
    label: "System",
    items: [{ href: "/admin/sync", label: "Synchronization", icon: "sync" }],
  },
];

/** A flat list, for the mobile bar and for any lookup. */
export const adminNav: readonly AdminNavItem[] = adminNavGroups.flatMap((group) => group.items);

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
  clients: "/admin/clients",
  projects: "/admin/projects",
};
