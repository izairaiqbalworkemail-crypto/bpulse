"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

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
  const router = useRouter();
  const pathname = usePathname();
  const base = "/admin/projects/" + projectId;
  const current = pathname.slice(base.length).replace(/^\//, "").split("/")[0] ?? "";

  return (
    <>
      <label className={styles.projectMenu}>
        Project section
        <select
          value={current}
          onChange={(event) => router.push(base + (event.target.value ? "/" + event.target.value : ""))}
        >
          {tabs.map((item) => (
            <option key={item.segment} value={item.segment}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <nav
        className={`${styles.filters} ${styles.projectTabs}`}
        aria-label="Project"
        style={{ marginBottom: 16 }}
      >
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
    </>
  );
}
