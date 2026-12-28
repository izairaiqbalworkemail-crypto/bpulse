"use client";

import { useState } from "react";

/**
 * Staff-only recovery controls for the durable sync queue. Both actions are
 * idempotent: reconcile re-arms work, retry re-arms dead-lettered jobs. Neither
 * touches Kept unless a job is actually due.
 */
export function SyncControls() {
  const [busy, setBusy] = useState<"reconcile" | "retry" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: "reconcile" | "retry") {
    setBusy(action);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        enqueued?: number;
        synced?: number;
        failed?: number;
        rearmed?: number;
      };
      if (!response.ok || !data.ok) {
        setMessage("That did not complete. Try again shortly.");
      } else if (action === "retry") {
        setMessage(`Re-armed ${data.rearmed ?? 0} failed ${data.rearmed === 1 ? "job" : "jobs"}.`);
      } else {
        setMessage(
          `Queued ${data.enqueued ?? 0}, synced ${data.synced ?? 0}, ${data.failed ?? 0} still pending.`,
        );
      }
    } catch {
      setMessage("That did not complete. Try again shortly.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => run("reconcile")}
        disabled={busy !== null}
        className="rounded-full bg-ink px-4 py-2 font-plex-sans text-[13px] text-paper disabled:opacity-60"
      >
        {busy === "reconcile" ? "Reconciling…" : "Reconcile now"}
      </button>
      <button
        type="button"
        onClick={() => run("retry")}
        disabled={busy !== null}
        className="rounded-full border border-ink/20 px-4 py-2 font-plex-sans text-[13px] text-ink disabled:opacity-60"
      >
        {busy === "retry" ? "Retrying…" : "Retry failed"}
      </button>
      {message ? (
        <span role="status" className="font-plex-mono text-[11px] uppercase tracking-[0.08em] text-quill/70">
          {message}
        </span>
      ) : null}
    </div>
  );
}
