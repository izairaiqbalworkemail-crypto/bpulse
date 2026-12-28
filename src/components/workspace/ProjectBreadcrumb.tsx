"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "@/app/workspace/workspace.module.css";

export function ProjectBreadcrumb({
  projectId,
  name,
  stage,
}: {
  projectId: string;
  name: string;
  stage: string;
}) {
  const router = useRouter();
  const base = "/workspace/projects/" + projectId;
  const section = usePathname().slice(base.length + 1);
  return (
    <header className={styles.projectHeader}>
      <nav aria-label="Breadcrumb">
        <Link href="/workspace/projects">Projects</Link>
        {section && (
          <>
            <span aria-hidden="true">/</span>
            <Link href={base}>{name}</Link>
          </>
        )}
      </nav>
      <h1>
        {section ? section.charAt(0).toUpperCase() + section.slice(1) : name}
      </h1>
      {!section && <span>{stage}</span>}
      <select
        className={styles.sectionJump}
        aria-label="Project section"
        value="jump"
        onChange={(event) =>
          router.push(
            base + (event.target.value ? "/" + event.target.value : "")
          )
        }
      >
        <option disabled value="jump">
          Sections
        </option>
        <option value="">Project overview</option>
        {[
          "updates",
          "roadmap",
          "deliverables",
          "documents",
          "decisions",
          "handbook",
          "handover",
        ].map((item) => (
          <option key={item} value={item}>
            {item[0].toUpperCase() + item.slice(1)}
          </option>
        ))}
      </select>
    </header>
  );
}
