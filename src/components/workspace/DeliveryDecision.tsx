"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { decideDeliverable } from "@/lib/platform/client-actions";
import styles from "@/app/workspace/workspace.module.css";

/**
 * The client's decision on one delivery version. The server re-checks that the
 * version is still the latest before recording anything, so a stale tab cannot
 * approve superseded work.
 */
export function DeliveryDecision({
  versionId,
  status,
  canDecide,
}: {
  versionId: string;
  status: string;
  canDecide: boolean;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  if (!canDecide) {
    return (
      <p className={styles.decisionClosed}>
        {status === "approved"
          ? "You approved this version."
          : status === "changes_requested"
            ? "You asked for changes to this version."
            : "This version is no longer open for review."}
      </p>
    );
  }

  function decide(decision: "approved" | "changes_requested") {
    setError(null);
    setDone(null);
    startTransition(async () => {
      const result = await decideDeliverable({ versionId, decision, note });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDone(
        decision === "approved"
          ? "Approved. The studio has been told."
          : "Changes requested. The studio will revise this delivery.",
      );
      setNote("");
      router.refresh();
    });
  }

  return (
    <div className={styles.decision}>
      <label className={styles.decisionLabel} htmlFor={"note-" + versionId}>
        Note to the studio {status === "submitted" ? "(required to request changes)" : ""}
      </label>
      <textarea
        id={"note-" + versionId}
        className={styles.decisionInput}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        rows={3}
        maxLength={4000}
        placeholder="What should change, or what to check?"
        disabled={pending}
      />
      <div className={styles.decisionActions}>
        <button
          type="button"
          className={styles.decisionApprove}
          onClick={() => decide("approved")}
          disabled={pending}
        >
          {pending ? "Saving…" : "Approve this version"}
        </button>
        <button
          type="button"
          className={styles.decisionChanges}
          onClick={() => decide("changes_requested")}
          disabled={pending}
        >
          Request changes
        </button>
      </div>
      {error ? (
        <p className={styles.decisionError} role="alert">
          {error}
        </p>
      ) : null}
      {done ? (
        <p className={styles.decisionDone} role="status">
          {done}
        </p>
      ) : null}
    </div>
  );
}
