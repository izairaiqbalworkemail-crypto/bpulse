"use client";

import { useDraft } from "@/components/workspace/Drafts";
import styles from "@/app/admin/admin.module.css";
import { useRouter } from "next/navigation";
import { useState } from "react";

export type PublishedReply = {
  id: string;
  createdAt: string;
  subject: string | null;
  body: string;
  delivery: string;
  sentAt: string | null;
};

type Props = {
  to: string;
  subject: string;
  submissionId?: string;
  replies?: Pick<PublishedReply, "id" | "delivery" | "subject">[];
};

const deliveryLabel: Record<string, string> = {
  sent: "Email accepted",
  pending: "Email pending",
  failed: "Email failed",
};

/**
 * Staff reply composer.
 *
 * Every open composer owns one idempotency key, so a double click cannot
 * publish or email twice. A reply is published before it is emailed; if the
 * email fails the text stays published and this panel offers a retry.
 */
export function ReplyComposer({
  to,
  subject,
  submissionId,
  replies = [],
}: Readonly<Props>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const [status, setStatus] = useState("");
  const [message, setMessage, replyId, clear] = useDraft(
    "reply:" + (submissionId ?? to),
    () =>
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : ""
  );

  async function send() {
    setPending(true);
    setStatus("");
    try {
      const response = await fetch("/api/admin/reply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          to,
          subject,
          message,
          submissionId: submissionId ?? null,
          replyId: replyId || null,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        delivery?: string;
        duplicate?: boolean;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Reply failed.");
      }
      setStatus(
        submissionId
          ? `Published to the workspace. ${deliveryLabel[data.delivery ?? "pending"]}.`
          : "Email accepted."
      );
      clear();
      setOpen(false);
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Reply failed.");
    } finally {
      setPending(false);
    }
  }

  async function retry(id: string) {
    setPending(true);
    setStatus("");
    try {
      const response = await fetch("/api/admin/reply/retry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ replyId: id }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        delivery?: string;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Retry failed.");
      }
      setStatus("Email accepted.");
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Retry failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      {replies.length > 0 && (
        <details>
          <summary className={styles.link}>
            Email notifications ({replies.length})
          </summary>
          <ul>
            {replies.map((reply) => (
              <li key={reply.id} className={styles.formActions}>
                <span className={styles.sectionNote}>
                  {reply.subject} · {deliveryLabel[reply.delivery]}
                </span>
                {reply.delivery === "failed" && submissionId && (
                  <button
                    type="button"
                    className={styles.buttonQuiet}
                    onClick={() => void retry(reply.id)}
                    disabled={pending}
                  >
                    Retry email
                  </button>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
      <button
        type="button"
        className={styles.buttonQuiet}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Close reply" : replies.length ? "Reply again" : "Reply"}
      </button>
      {open && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Reply to {to}</span>
            <textarea
              className={styles.textarea}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={5}
              minLength={10}
              required
              disabled={pending}
            />
          </label>
          <button
            type="submit"
            className={styles.button}
            disabled={pending || message.trim().length < 10}
          >
            {pending
              ? "Saving…"
              : submissionId
                ? "Publish reply"
                : "Send email"}
          </button>
        </form>
      )}
      {status && (
        <p role="status" className={styles.sectionNote}>
          {status}
        </p>
      )}
    </div>
  );
}
