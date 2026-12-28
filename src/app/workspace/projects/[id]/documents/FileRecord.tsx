import Image from "next/image";
import type { ReactNode } from "react";
import { formatDay } from "@/lib/workspace/format";
import type { ProjectDocument } from "@/lib/db/schema";
import styles from "./files.module.css";

function size(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

/** Only plain display fields reach markup. Image requests bypass the public image optimizer. */
export function FileRecord({
  file,
  staff = false,
  actions,
}: {
  file: ProjectDocument;
  staff?: boolean;
  actions?: ReactNode;
}) {
  const href = `/api/${staff ? "admin" : "workspace"}/documents/${file.id}`;
  const preview =
    ["image/png", "image/jpeg", "image/webp"].includes(file.mimeType) &&
    file.status !== "revoked";
  const shared = file.status === "available";
  return (
    <article className={styles.file}>
      {!staff && preview && shared && (
        <Image
          className={styles.thumbnail}
          unoptimized
          src={href + "?preview=1"}
          alt=""
          width={420}
          height={250}
        />
      )}
      <div className={styles.row}>
        <span className={styles.icon} aria-hidden="true">
          {file.name.split(".").at(-1)?.slice(0, 5)}
        </span>
        <div className={styles.name}>
          <h3>{file.name}</h3>
          <p>
            {file.category} · {size(file.byteSize)} ·{" "}
            {formatDay(file.createdAt)} · Version {file.version}
          </p>
        </div>
        {staff ? (
          <span className={styles.status} data-status={file.status}>
            {shared
              ? "Shared"
              : file.status === "quarantined"
                ? "Awaiting review"
                : "Revoked"}
          </span>
        ) : null}
      </div>
      <div className={styles.actions}>
        {shared ? (
          <a
            href={href}
            download
            aria-label={`Download ${file.name}, version ${file.version}`}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.7"
              fill="none"
              aria-hidden="true"
            >
              <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
            </svg>
            Download
          </a>
        ) : null}
        {actions}
      </div>
      {preview ? (
        <details className={styles.preview}>
          <summary
            aria-label={`Preview image of ${file.name}, version ${file.version}`}
          >
            Preview image
          </summary>
          <Image
            unoptimized
            src={href + "?preview=1"}
            width={1280}
            height={720}
            alt={file.name + " preview"}
          />
        </details>
      ) : null}
    </article>
  );
}
