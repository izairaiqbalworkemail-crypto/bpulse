"use client";

import { useState } from "react";

import styles from "@/app/admin/admin.module.css";

const submissionStatuses = [
  "received",
  "triaged",
  "contacted",
  "awaiting_client",
  "qualified",
  "closed",
] as const;

type SubmissionStatus = (typeof submissionStatuses)[number];

type Props = {
  id: string;
  current: string;
};

export function StatusPicker({ id, current }: Readonly<Props>) {
  const initial = submissionStatuses.includes(current as SubmissionStatus)
    ? (current as SubmissionStatus)
    : "received";
  const [status, setStatus] = useState<SubmissionStatus>(initial);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");

  async function save() {
    setPending(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/submissions/status", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Status update failed.");
      }
      setNotice("Saved");
      window.location.reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Status update failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <div className={styles.pickerRow}>
        <select
          aria-label="Workflow status"
          value={status}
          onChange={(event) => setStatus(event.target.value as SubmissionStatus)}
          disabled={pending}
          className={styles.pickerSelect}
        >
          {submissionStatuses.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void save()}
          disabled={pending || status === current}
          className={styles.pickerButton}
        >
          Save status
        </button>
      </div>
      {notice ? (
        <p className={styles.sectionNote} role="status" aria-live="polite">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
