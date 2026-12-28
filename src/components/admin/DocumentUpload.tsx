"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import styles from "@/app/admin/admin.module.css";

/**
 * Upload a document. The route writes it to private storage and records it as
 * quarantined; it becomes readable by the client only after "Clear".
 */
export function DocumentUpload({
  engagementId,
  limitMiB,
}: {
  engagementId: string;
  limitMiB: number;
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
        data.set("engagementId", engagementId);
        const file = data.get("file");
        if (!(file instanceof File) || file.size === 0) {
          setError("Choose a file to upload.");
          return;
        }
        if (file.size > limitMiB * 1024 * 1024) {
          setMessage(null);
          setError(`Choose a file up to ${limitMiB} MB.`);
          return;
        }
        setMessage(null);
        setError(null);
        startTransition(async () => {
          try {
            const response = await fetch("/api/admin/documents", {
              method: "POST",
              body: data,
            });
            if (response.status === 413) {
              setError(
                "The upload was too large for this server. Choose a smaller file."
              );
              return;
            }
            const payload = (await response.json()) as {
              ok: boolean;
              message?: string;
              error?: string;
            };
            if (!response.ok || !payload.ok) {
              setError(payload.error ?? "The upload failed.");
              return;
            }
            setMessage(payload.message ?? "Uploaded.");
            form.current?.reset();
            router.refresh();
          } catch {
            setError("The upload failed. Check your connection and try again.");
          }
        });
      }}
    >
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="doc-file">
          File
        </label>
        <input
          id="doc-file"
          name="file"
          type="file"
          required
          disabled={pending}
          accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.svg,.txt,.md,.csv,.json,.zip,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.webm"
          style={{ width: "100%", minHeight: 42 }}
          className={styles.input}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="doc-category">
          Category
        </label>
        <select
          id="doc-category"
          name="category"
          disabled={pending}
          style={{ width: "100%", minHeight: 42 }}
          className={styles.input}
          defaultValue="general"
        >
          <option value="general">General</option>
          <option value="deliverable">Deliverable</option>
          <option value="design">Design</option>
          <option value="document">Document</option>
          <option value="source">Source</option>
          <option value="handover">Handover</option>
        </select>
      </div>
      <div className={`${styles.field} ${styles.formGridFull}`}>
        <p className={styles.sectionNote}>
          Use PNG, JPEG or WebP for project screenshots. Upload the same file
          name in the same category to create a new version. Earlier versions
          stay available until revoked.
        </p>
      </div>
      <div className={styles.formActions + " " + styles.formGridFull}>
        <button
          type="submit"
          className={styles.button}
          disabled={pending}
          style={{ minHeight: 42 }}
        >
          {pending ? "Uploading…" : "Upload"}
        </button>
        {message ? (
          <span className={styles.sectionNote} role="status">
            {message}
          </span>
        ) : null}
        {error ? (
          <span
            className={styles.sectionNote}
            role="alert"
            style={{ color: "#b4451f" }}
          >
            {error}
          </span>
        ) : null}
      </div>
    </form>
  );
}
