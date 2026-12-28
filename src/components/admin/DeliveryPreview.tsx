"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { deliveryLink } from "@/lib/platform/delivery-media";
import admin from "@/app/admin/admin.module.css";
import styles from "@/components/workspace/DeliveryReview.module.css";

/** Snapshot the adjacent editor. This control never persists or publishes a draft. */
export function DeliveryPreview({
  title,
  summary,
  version,
}: {
  title: string;
  summary: string | null;
  version: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<FormData | null>(null);
  const value = (key: string) => String(draft?.get(key) || "").trim();
  const image = value("screenshotId");
  const demo = deliveryLink(value("demoUrl"));
  const walkthrough = deliveryLink(value("walkthroughUrl"));

  return (
    <div className={admin.field}>
      <button
        type="button"
        className={admin.buttonQuiet}
        aria-haspopup="dialog"
        onClick={(event) => {
          const form = event.currentTarget.form;
          if (!form) return;
          setDraft(new FormData(form));
          dialog.current?.showModal();
        }}
      >
        Preview delivery
      </button>
      <dialog
        aria-label="Delivery preview"
        className={`${styles.dialog} ${styles.preview}`}
        ref={dialog}
        onClose={() => setDraft(null)}
      >
        <div className={styles.dialogHead}>
          <p className={styles.eyebrow}>Client preview · Version {version}</p>
          <button
            type="button"
            className={styles.close}
            onClick={() => dialog.current?.close()}
            aria-label="Close preview"
          >
            ×
          </button>
        </div>
        <h3 className={styles.heading}>{title}</h3>
        {summary && <p className={styles.prose}>{summary}</p>}
        <div className={styles.notes}>
          {image && (
            <div className={styles.image}>
              <Image
                unoptimized
                src={`/api/admin/documents/${image}?preview=1`}
                alt={`Screenshot of ${title}`}
                width={960}
                height={640}
              />
            </div>
          )}
          <div>
            <h3>What changed</h3>
            <p className={styles.prose}>
              {value("notes") || "Add version notes before sharing."}
            </p>
          </div>
          <div>
            <h3>What to check</h3>
            <p className={styles.prose}>
              {value("reviewGuide") ||
                "Add review instructions before sharing."}
            </p>
          </div>
        </div>
        <div className={styles.links}>
          {demo && (
            <a href={demo} target="_blank" rel="noopener noreferrer">
              Open latest build
            </a>
          )}
          {walkthrough && (
            <a href={walkthrough} target="_blank" rel="noopener noreferrer">
              Watch walkthrough
            </a>
          )}
        </div>
      </dialog>
    </div>
  );
}
