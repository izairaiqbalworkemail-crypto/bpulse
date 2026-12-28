"use client";

import { useDraft } from "./Drafts";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import styles from "@/app/workspace/workspace.module.css";

const MIN = 2;
const MAX = 4000;

function newDraftId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "";
}

/**
 * The client composer. One draft id per message, reused on retry, so a lost
 * response cannot store a duplicate. The text is kept on a recoverable error
 * and only cleared once the server confirms the save.
 */
export function Composer({ submissionId }: { submissionId: string }) {
  const router = useRouter();
  const [text, setText, draftId, clear] = useDraft(
    "client:" + submissionId,
    newDraftId
  );
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (location.hash === "#message")
      document.getElementById("message")?.focus();
  }, [submissionId]);

  function insertTopic() {
    if (location.hash !== "#message") return;
    const key = "question:" + submissionId;
    try {
      const item = JSON.parse(sessionStorage.getItem(key) || "null");
      sessionStorage.removeItem(key);
      if (item?.expires > Date.now() && typeof item.topic === "string") {
        setText((current) => current || `About ${item.topic.slice(0, 220)} — `);
      }
    } catch {
      /* Browser storage is optional. */
    }
  }

  const canSend = text.trim().length >= MIN && state !== "sending";

  async function send() {
    if (!canSend) return;
    setState("sending");
    try {
      const response = await fetch("/api/workspace/message", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ submissionId, messageId: draftId, body: text }),
      });
      if (!response.ok) throw new Error("send failed");
      clear();
      setState("idle");
      router.refresh();
      setTimeout(
        () =>
          endRef.current?.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
          }),
        250
      );
    } catch {
      setState("error");
    }
  }

  return (
    <div className={styles.composer} ref={endRef}>
      <label className={styles.composerLabel} htmlFor="message">
        Message the studio
      </label>
      <textarea
        id="message"
        className={styles.composerInput}
        value={text}
        maxLength={MAX}
        rows={4}
        onFocus={insertTopic}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            void send();
          }
        }}
        placeholder="Write a follow-up, ask a question, or share an update…"
        aria-describedby="composer-hint"
      />
      <div className={styles.composerFoot}>
        <span className={styles.composerHint} id="composer-hint">
          {state === "error"
            ? "Not sent — your text is still here."
            : "Ctrl/⌘ + Enter to send · replies appear here"}
        </span>
        <button
          type="button"
          className={styles.primary}
          onClick={() => void send()}
          disabled={!canSend}
        >
          {state === "sending" ? "Sending…" : "Send message"}
        </button>
      </div>
      {state === "error" ? (
        <p className={styles.composerError} role="alert">
          Your message was not sent. Nothing was lost — press Send message
          again.
        </p>
      ) : null}
    </div>
  );
}
