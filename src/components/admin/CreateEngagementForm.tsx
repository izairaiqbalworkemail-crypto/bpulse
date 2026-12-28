"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { createEngagement } from "@/lib/platform/admin-actions";
import styles from "@/app/admin/admin.module.css";

/**
 * Create a project. The organization is reused when the enquiry's client
 * already owns one, so a returning client does not get a second organization.
 */
export function CreateEngagementForm({
  candidates,
}: {
  candidates: Array<{ id: string; label: string }>;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();

  return (
    <form
      ref={form}
      className={styles.formGrid}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setMessage(null);
        setError(null);
        startTransition(async () => {
          const result = await createEngagement({
            submissionId: typeof data.get("submissionId") === "string" ? String(data.get("submissionId")) : undefined,
            organizationName: String(data.get("organizationName") ?? ""),
            name: String(data.get("name") ?? ""),
            summary: String(data.get("summary") ?? ""),
            stage: String(data.get("stage") ?? "scoping"),
            keptProjectRef: String(data.get("keptProjectRef") ?? ""),
          });
          if (result.ok) {
            setMessage(result.message ?? "Project created.");
            event.currentTarget.reset();
            router.push("/admin/projects/" + result.id);
            router.refresh();
          } else {
            setError(result.error ?? "That did not work.");
          }
        });
      }}
    >
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="ce-submission">
          From an enquiry
        </label>
        <select id="ce-submission" name="submissionId" className={styles.input} defaultValue="">
          <option value="">No enquiry — start blank</option>
          {candidates.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.label}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="ce-org">
          Organization
        </label>
        <input id="ce-org" name="organizationName" className={styles.input} required maxLength={120} placeholder="Northwind Books" />
      </div>

      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="ce-name">
          Project name
        </label>
        <input id="ce-name" name="name" className={styles.input} required maxLength={160} placeholder="Multilingual booking platform" />
      </div>

      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="ce-stage">
          Stage
        </label>
        <select id="ce-stage" name="stage" className={styles.input} defaultValue="scoping">
          <option value="scoping">Scoping</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="ce-kept">
          Kept project reference (internal)
        </label>
        <input id="ce-kept" name="keptProjectRef" className={styles.input} maxLength={120} placeholder="kept-project-id" />
      </div>

      <div className={`${styles.field} ${styles.formGridFull}`}>
        <label className={styles.fieldLabel} htmlFor="ce-summary">
          Client-facing summary
        </label>
        <textarea id="ce-summary" name="summary" className={styles.textarea} rows={2} maxLength={600} placeholder="One paragraph the client reads first." />
      </div>

      <div className={styles.formActions}>
        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Creating…" : "Create project"}
        </button>
        {message ? (
          <span className={styles.sectionNote} role="status">
            {message}
          </span>
        ) : null}
        {error ? (
          <span className={styles.sectionNote} role="alert" style={{ color: "#b4451f" }}>
            {error}
          </span>
        ) : null}
      </div>
    </form>
  );
}
