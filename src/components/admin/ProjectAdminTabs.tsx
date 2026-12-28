"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "@/app/admin/admin.module.css";

const tabs = [
  { segment: "", label: "Overview" },
  { segment: "updates", label: "Updates" },
  { segment: "milestones", label: "Milestones" },
  { segment: "deliverables", label: "Deliverables" },
  { segment: "documents", label: "Documents" },
  { segment: "decisions", label: "Decisions" },
  { segment: "handbook", label: "Handbook" },
  { segment: "handover", label: "Handover" },
  { segment: "people", label: "People" },
];

/** Project-scoped operations tabs. Keeps the sidebar short. */
export function ProjectAdminTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const base = "/admin/projects/" + projectId;
  const current = pathname.slice(base.length).replace(/^\//, "").split("/")[0] ?? "";

  return (
    <nav className={styles.filters} aria-label="Project" style={{ marginBottom: 16 }}>
      {tabs.map((tab) => {
        const active = current === tab.segment;
        return (
          <Link
            key={tab.segment || "overview"}
            href={tab.segment ? base + "/" + tab.segment : base}
            className={active ? styles.button : styles.buttonQuiet}
            aria-current={active ? "page" : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
