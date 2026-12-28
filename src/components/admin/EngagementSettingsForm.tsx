"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { updateEngagement } from "@/lib/platform/admin-actions";
import styles from "@/app/admin/admin.module.css";

export type EngagementSettings = {
  id: string;
  name: string;
  summary: string | null;
  stage: string;
  visibility: string;
  keptProjectRef: string | null;
  targetAt: string | null;
  timeZone: string;
  coverId: string | null;
  images: { id: string; name: string }[];
};

export function EngagementSettingsForm({ engagement }: { engagement: EngagementSettings }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  return (
    <form
      className={styles.formGrid}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setMessage(null);
        setError(null);
        startTransition(async () => {
          const result = await updateEngagement({
            engagementId: engagement.id,
            name: String(data.get("name") ?? ""),
            summary: String(data.get("summary") ?? ""),
            stage: String(data.get("stage") ?? ""),
            visibility: String(data.get("visibility") ?? ""),
            keptProjectRef: String(data.get("keptProjectRef") ?? ""),
            coverId: String(data.get("coverId") ?? ""),
            timeZone: String(data.get("timeZone") ?? ""),
            targetAt: String(data.get("targetAt") ?? ""),
          });
          if (result.ok) {
            setMessage(result.message ?? "Saved.");
            router.refresh();
          } else {
            setError(result.error ?? "That did not work.");
          }
        });
      }}
    >
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="es-name">
          Project name
        </label>
        <input
          id="es-name"
          name="name"
          className={styles.input}
          defaultValue={engagement.name}
          required
          maxLength={160}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="es-stage">
          Stage
        </label>
        <select id="es-stage" name="stage" className={styles.input} defaultValue={engagement.stage}>
          <option value="scoping">Scoping</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="es-visibility">
          Visibility
        </label>
        <select
          id="es-visibility"
          name="visibility"
          className={styles.input}
          defaultValue={engagement.visibility}
        >
          <option value="published">Published to clients</option>
          <option value="internal">Internal only</option>
        </select>
      </div>
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="es-target">
          Target date
        </label>
        <input
          id="es-target"
          name="targetAt"
          type="date"
          className={styles.input}
          defaultValue={engagement.targetAt ? engagement.targetAt.slice(0, 10) : ""}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="es-kept">
          Kept reference (internal)
        </label>
        <input
          id="es-kept"
          name="keptProjectRef"
          className={styles.input}
          defaultValue={engagement.keptProjectRef ?? ""}
          maxLength={120}
        />
      </div>
      <div className={`${styles.field} ${styles.formGridFull}`}>
        <label className={styles.fieldLabel} htmlFor="es-summary">
          Client-facing summary
        </label>
        <textarea
          id="es-summary"
          name="summary"
          className={styles.textarea}
          rows={2}
          maxLength={600}
          defaultValue={engagement.summary ?? ""}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="es-time" className={styles.fieldLabel}>
          Project time zone
        </label>
        <input
          className={styles.input}
          name="timeZone"
          id="es-time"
          defaultValue={engagement.timeZone}
          required
          placeholder="Europe/London"
        />
      </div>
      <div className={`${styles.field} ${styles.formGridFull}`}>
        <label htmlFor="es-cover" className={styles.fieldLabel}>
          Project cover
        </label>
        <select
          className={styles.input}
          name="coverId"
          id="es-cover"
          defaultValue={engagement.coverId ?? ""}
        >
          <option value="">Use project text only</option>
          {engagement.images.map((image) => (
            <option key={image.id} value={image.id}>
              {image.name}
            </option>
          ))}
        </select>
        <a className={styles.link} href={`/admin/projects/${engagement.id}/documents`}>
          Upload and clear an image in Documents
        </a>
      </div>
      <div className={styles.formActions}>
        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Saving…" : "Save project"}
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
