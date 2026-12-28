"use client";

import { useState } from "react";

import styles from "@/app/admin/admin.module.css";

const submissionOutcomes = [
  "new",
  "replied",
  "call_booked",
  "paid",
  "closed",
  "dead",
] as const;

type SubmissionOutcome = (typeof submissionOutcomes)[number];

type Props = {
  id: string;
  current: SubmissionOutcome;
  valueUsd?: string | null;
};

export function OutcomePicker({ id, current, valueUsd }: Readonly<Props>) {
  const [outcome, setOutcome] = useState<SubmissionOutcome>(current);
  const [value, setValue] = useState(valueUsd ?? "");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");

  async function save() {
    setPending(true);
    setStatus("");
    try {
      const response = await fetch("/api/admin/submissions/outcome", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, outcome, valueUsd: value }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Outcome update failed.");
      }
      setStatus("Saved");
      window.location.reload();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Outcome update failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <div className={styles.pickerRow}>
        <select
          value={outcome}
          onChange={(event) => setOutcome(event.target.value as SubmissionOutcome)}
          disabled={pending}
          className={styles.pickerSelect}
        >
          {submissionOutcomes.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void save()}
          disabled={pending}
          className={styles.pickerButton}
        >
          Save
        </button>
      </div>
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="value usd"
        disabled={pending}
        className={styles.pickerInput}
      />
      {status ? (
        <p className={styles.sectionNote} role="status" aria-live="polite">
          {status}
        </p>
      ) : null}
    </div>
  );
}
