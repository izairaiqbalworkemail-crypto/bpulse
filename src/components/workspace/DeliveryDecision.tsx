"use client";

import { useDraft } from "./Drafts";
import { useId, useRef, useState, useTransition } from "react";

import { decideDeliverable } from "@/lib/platform/client-actions";
import { Icon } from "./Icon";
import styles from "./DeliveryReview.module.css";

type Step = "review" | "approve" | "changes";

export function DeliveryDecision({
  versionId,
  title,
  version,
  reviewGuide,
  notes,
}: {
  versionId: string;
  title: string;
  version: number;
  reviewGuide: string | null;
  notes: string | null;
}) {
  const label = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>("review");
  const [feedback, setFeedback, , clear] = useDraft(
    "review:" + versionId,
    () => versionId
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function move(next: Step) {
    setStep(next);
    setError(null);
    heading.current?.focus();
  }

  function decide() {
    if (pending || step === "review") return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await decideDeliverable({
          versionId,
          decision: step === "approve" ? "approved" : "changes_requested",
          note: step === "changes" ? feedback : undefined,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        clear();
        // revalidatePath replaces this control with the saved decision.
        dialog.current?.close();
      } catch {
        setError(
          "We couldn’t confirm your decision. Check your connection and try again."
        );
      }
    });
  }

  return (
    <>
      <button
        type="button"
        className={styles.primary}
        aria-haspopup="dialog"
        onClick={() => {
          move("review");
          dialog.current?.showModal();
        }}
      >
        Review delivery <Icon name="arrow" />
      </button>
      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-labelledby={label}
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <div className={styles.dialogHead}>
          <p className={styles.eyebrow}>
            {title} · Version {version}
          </p>
          <button
            type="button"
            aria-label="Close review"
            disabled={pending}
            className={styles.close}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <h3 ref={heading} id={label} tabIndex={-1} className={styles.heading}>
          {step === "review"
            ? "Review this version"
            : step === "approve"
              ? `Approve version ${version}?`
              : "Request changes"}
        </h3>
        {step === "review" && (
          <>
            <p className={styles.prose}>
              {reviewGuide ||
                notes ||
                "Check the delivery against your requirements."}
            </p>
            <p className={styles.hint}>
              Approval closes this review. Any new version will need a separate
              decision.
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primary}
                onClick={() => move("approve")}
              >
                Approve version {version}
              </button>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => move("changes")}
              >
                Request changes
              </button>
            </div>
          </>
        )}
        {step !== "review" && (
          <>
            {step === "changes" ? (
              <>
                <label className={styles.label} htmlFor={`feedback-${label}`}>
                  What would you like us to change?
                </label>
                <textarea
                  id={`feedback-${label}`}
                  className={styles.feedback}
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  rows={4}
                  maxLength={4000}
                  disabled={pending}
                  aria-describedby={`hint-${label}`}
                />
                <p className={styles.hint} id={`hint-${label}`}>
                  Use at least 10 characters. Sending this closes the review and
                  shares your note with project participants.
                </p>
              </>
            ) : (
              <p className={styles.prose}>
                The team will see this version as approved. Your decision will
                be saved in the project history and cannot be undone.
              </p>
            )}
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primary}
                disabled={
                  pending || (step === "changes" && feedback.trim().length < 10)
                }
                onClick={decide}
              >
                {pending
                  ? "Saving…"
                  : step === "approve"
                    ? "Confirm approval"
                    : "Send request"}
              </button>
              <button
                type="button"
                className={styles.secondary}
                disabled={pending}
                onClick={() => move("review")}
              >
                Back
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
