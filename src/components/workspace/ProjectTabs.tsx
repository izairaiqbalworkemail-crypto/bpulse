"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "@/app/workspace/workspace.module.css";

const tabs = [
  { segment: "", label: "Overview" },
  { segment: "updates", label: "Updates" },
  { segment: "roadmap", label: "Roadmap" },
  { segment: "deliverables", label: "Deliverables" },
  { segment: "documents", label: "Documents" },
  { segment: "decisions", label: "Decisions" },
  { segment: "handbook", label: "Handbook" },
  { segment: "handover", label: "Handover" },
];

/** The project tabs. Active state follows the URL, so a tab is bookmarkable. */
export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const base = "/workspace/projects/" + projectId;
  const current = pathname.slice(base.length).replace(/^\//, "").split("/")[0] ?? "";

  return (
    <nav className={styles.projectTabs} aria-label="Project">
      {tabs.map((tab) => {
        const active = current === tab.segment;
        return (
          <Link
            key={tab.segment || "overview"}
            href={tab.segment ? base + "/" + tab.segment : base}
            className={`${styles.projectTab} ${active ? styles.projectTabActive : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
