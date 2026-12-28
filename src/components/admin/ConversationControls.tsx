"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import styles from "@/app/admin/admin.module.css";

/**
 * Staff conversation controls. Every action is a single POST to the audited
 * route; the button disables while it runs and the page refreshes on success.
 */
export function ConversationControls({
  submissionId,
  status,
}: {
  submissionId: string;
  status: "open" | "resolved";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "read" | "resolve" | "reopen") {
    setBusy(action);
    setError(null);
    try {
      const response = await fetch("/api/admin/conversation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ submissionId, action }),
      });
      if (!response.ok) throw new Error("failed");
      router.refresh();
    } catch {
      setError("That did not complete. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className={styles.buttonQuiet}
        onClick={() => void act("read")}
        disabled={busy !== null}
      >
        {busy === "read" ? "Saving…" : "Mark read"}
      </button>
      {status === "resolved" ? (
        <button
          type="button"
          className={styles.buttonQuiet}
          onClick={() => void act("reopen")}
          disabled={busy !== null}
        >
          {busy === "reopen" ? "Reopening…" : "Reopen"}
        </button>
      ) : (
        <button
          type="button"
          className={styles.buttonQuiet}
          onClick={() => void act("resolve")}
          disabled={busy !== null}
        >
          {busy === "resolve" ? "Resolving…" : "Resolve"}
        </button>
      )}
      {error ? (
        <span role="alert" className="font-plex-sans text-[12px] text-ember">
          {error}
        </span>
      ) : null}
    </div>
  );
}
