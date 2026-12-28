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
  const [progress, setProgress] = useState(0);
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
            setProgress(0);
            const response = await new Promise<XMLHttpRequest>(
              (resolve, reject) => {
                const request = new XMLHttpRequest();
                request.open("POST", "/api/admin/documents");
                request.timeout = 120000;
                request.upload.onprogress = (event) => {
                  if (event.lengthComputable && event.total)
                    setProgress(Math.floor((event.loaded * 100) / event.total));
                };
                request.onload = () => resolve(request);
                request.onerror =
                  request.onabort =
                  request.ontimeout =
                    () => reject(new Error("Upload interrupted"));
                request.send(data);
              }
            );
            if ([401, 403, 404].includes(response.status)) {
              setError(
                "Check your studio access and sign in again before uploading."
              );
              return;
            }
            if (response.status === 413) {
              setError(
                "The upload was too large for this server. Choose a smaller file."
              );
              return;
            }
            const payload = JSON.parse(response.responseText) as {
              ok: boolean;
              message?: string;
              error?: string;
            };
            if (
              response.status < 200 ||
              response.status >= 300 ||
              !payload.ok
            ) {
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
        {pending && (
          <span className={styles.sectionNote} role="status">
            <progress aria-label="File upload" max="100" value={progress} />{" "}
            {progress === 100 ? "Saving privately…" : progress + "%"}
          </span>
        )}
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
