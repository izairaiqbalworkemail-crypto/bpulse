"use client";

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
  replies?: PublishedReply[];
};

const deliveryLabel: Record<string, string> = {
  sent: "Delivered",
  pending: "Publishing",
  failed: "Email failed",
};

/**
 * Staff reply composer.
 *
 * Every open composer owns one idempotency key, so a double click cannot
 * publish or email twice. A reply is published before it is emailed; if the
 * email fails the text stays published and this panel offers a retry.
 */
export function ReplyComposer({ to, subject, submissionId, replies = [] }: Readonly<Props>) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState(
    "Thanks for the note. We reviewed what you sent and can reply with next steps if you share one blocker in detail.",
  );
  const [status, setStatus] = useState("");
  const [replyId] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "",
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
      if (data.delivery === "failed") {
        setStatus("Published to the workspace. Email failed — use Retry.");
        return;
      }
      setStatus(data.duplicate ? "Already published and delivered." : "Published and delivered.");
      window.location.reload();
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
      const data = (await response.json()) as { ok?: boolean; error?: string; delivery?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Retry failed.");
      }
      setStatus("Delivered.");
      window.location.reload();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Retry failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      {replies.length > 0 ? (
        <ul className="mb-2 space-y-1.5">
          {replies.map((reply) => (
            <li key={reply.id} className="border border-ink/15 bg-paper px-2 py-1.5">
              <div className="flex items-center gap-2">
                <span className="font-plex-mono text-[10px] uppercase tracking-[0.08em] text-quill/65">
                  {reply.delivery === "sent" ? "Delivered" : deliveryLabel[reply.delivery] ?? reply.delivery}
                </span>
                {reply.delivery !== "sent" && submissionId ? (
                  <button
                    type="button"
                    onClick={() => void retry(reply.id)}
                    disabled={pending}
                    className="ml-auto border border-ink/25 px-1.5 py-0.5 font-plex-mono text-[10px] uppercase tracking-[0.08em] text-ink hover:border-ink disabled:opacity-60"
                  >
                    Retry
                  </button>
                ) : null}
              </div>
              <p className="mt-1 font-plex-sans text-[12px] text-quill/80">{reply.subject ?? "Message"}</p>
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="border border-ink/25 px-2.5 py-1 font-plex-mono text-[11px] uppercase tracking-[0.08em] text-ink hover:border-ink"
      >
        {open ? "Close reply" : replies.length > 0 ? "Reply again" : "Reply"}
      </button>
      {open ? (
        <div className="mt-2 w-[24rem] max-w-[68vw] border border-ink/20 bg-paper p-3">
          <p className="font-plex-mono text-[11px] uppercase tracking-[0.08em] text-quill/65">To {to}</p>
          <p className="mt-1 font-plex-mono text-[11px] uppercase tracking-[0.08em] text-quill/65">{subject}</p>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={5}
            className="mt-2 w-full border border-ink/25 bg-paper px-2 py-1 font-newsreader text-[15px] text-quill"
          />
          <button
            type="button"
            onClick={() => void send()}
            disabled={pending}
            className="mt-2 bg-gold px-3 py-1.5 font-plex-sans text-[13px] text-ink disabled:opacity-70"
          >
            {pending ? "Publishing" : submissionId ? "Publish and send" : "Send"}
          </button>
          {status ? <p className="mt-1 font-plex-sans text-[12px] text-quill/70">{status}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
