"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
      <h1>{section ? section.charAt(0).toUpperCase() + section.slice(1) : name}</h1>
      {!section && <span>{stage}</span>}
    </header>
  );
}
