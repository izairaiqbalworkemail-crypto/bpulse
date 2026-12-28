"use client";

import { useState } from "react";

import styles from "@/app/admin/admin.module.css";

type Props = {
  id: string;
};

export function TriageButton({ id }: Readonly<Props>) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function markTriaged() {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/submissions/triage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Could not mark triaged.");
      }
      setMessage("Triaged");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not mark triaged.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void markTriaged()}
        disabled={pending}
        className={styles.pickerButton}
      >
        {pending ? "Saving" : "Mark triaged"}
      </button>
      {message ? (
        <p className={styles.sectionNote} role="status" aria-live="polite">
          {message}
        </p>
      ) : null}
    </div>
  );
}
