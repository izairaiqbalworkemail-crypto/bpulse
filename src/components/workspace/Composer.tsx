"use client";

import { storeDraft } from "@/lib/workspace/mailbox-actions";
import type { ClientDraft } from "@/lib/workspace/mailbox";
import s from "./Mailbox.module.css";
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
export function Composer({
  submissionId,
  initial,
  previews,
  drafts = [],
}: {
  submissionId: string;
  initial?: ClientDraft;
  drafts?: ClientDraft[];
  previews: Record<string, string>;
}) {
  const router = useRouter();
  const [text, setText, draftId, clear, replyTo, reply] = useDraft(
    "client:" + submissionId,
    newDraftId,
    initial
  );
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");

  const [save, setSave] = useState(initial ? "Draft restored" : "");
  const [revision, retrySave] = useState(0);
  const touched = useRef(false);
  const previousId = useRef(draftId);
  const restored = useRef(initial);
  const savedVersion = useRef<ClientDraft | null>(initial ?? null);
  const [conflict, setConflict] = useState(false);
  const chain = useRef(Promise.resolve());
  useEffect(() => {
    function refresh() {
      if (document.visibilityState === "visible") router.refresh();
    }
    function reconnect() {
      refresh();
      retrySave((n) => n + 1);
    }
    function onReply(e: Event) {
      const id = (e as CustomEvent).detail;
      if (
        state !== "sending" &&
        typeof id === "string" &&
        Object.hasOwn(previews, id)
      )
        reply(id);
    }
    window.addEventListener("workspace:reply", onReply);
    window.addEventListener("online", reconnect);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("workspace:reply", onReply);
      window.removeEventListener("online", reconnect);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reply, previews, router, state]);
  useEffect(() => {
    if (
      !touched.current &&
      restored.current?.id === draftId &&
      restored.current.text === text &&
      restored.current.replyTo === replyTo
    )
      return;
    if (previousId.current !== draftId) {
      previousId.current = draftId;
      touched.current = false;
    }
    if (!touched.current && !text) return;
    touched.current = true;
    if (state === "sending") return;
    let active = true;
    const timer = setTimeout(() => {
      chain.current = chain.current.then(async () => {
        if (active) setSave("Saving draft…");
        const draft = { text, id: draftId, replyTo };
        const previous =
          savedVersion.current?.id === draftId ? savedVersion.current : null;
        const ok = await storeDraft(submissionId, draft, previous).catch(
          () => false
        );
        if (ok === true) savedVersion.current = text ? draft : null;
        if (active) {
          setConflict(ok === "conflict");
          setSave(
            ok === "conflict"
              ? "A different version was saved in another tab. Your edits are still here."
              : ok
                ? text
                  ? "Draft saved"
                  : ""
                : "Draft not saved"
          );
        }
      });
    }, 750);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draftId, submissionId, text, replyTo, state, revision]);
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
    if (conflict) return;
    if (!canSend) return;
    setState("sending");
    try {
      if (state !== "error") {
        await chain.current;
        const current = { id: draftId, text, replyTo };
        const saved = await storeDraft(
          submissionId,
          current,
          savedVersion.current?.id === draftId ? savedVersion.current : null
        );
        if (saved === "conflict") {
          setState("idle");
          setConflict(true);
          setSave(
            "A different version was saved in another tab. Your edits are still here."
          );
          return;
        }
        if (saved === true) savedVersion.current = current;
      }
      const response = await fetch("/api/workspace/message", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          submissionId,
          messageId: draftId,
          body: text,
          replyTo,
        }),
      });
      if (!response.ok) throw new Error("send failed");
      clear();
      setSave("");
      setState("idle");
      router.refresh();
      setTimeout(
        () =>
          endRef.current?.scrollIntoView({
            block: "nearest",
            behavior: "auto",
          }),
        250
      );
    } catch {
      setState("error");
    }
  }

  return (
    <div className={styles.composer} ref={endRef}>
      {drafts.some((d) => d.id !== draftId) && (
        <details>
          <summary>Other saved drafts</summary>
          {drafts
            .filter((d) => d.id !== draftId)
            .map((d) => (
              <p key={d.id}>
                {d.text}{" "}
                <button
                  disabled={state === "sending"}
                  type="button"
                  onClick={() => {
                    setText(
                      (current) => (current ? current + "\n" + d.text : d.text),
                      true
                    );
                    setConflict(false);
                  }}
                >
                  Copy into new draft
                </button>
              </p>
            ))}
        </details>
      )}
      <label className={styles.composerLabel} htmlFor="message">
        Message the studio
      </label>
      {replyTo && (
        <div className={s.replyContext}>
          Replying to {previews[replyTo]}{" "}
          <button
            disabled={state === "sending"}
            type="button"
            onClick={() => reply(null)}
          >
            Cancel reply
          </button>
        </div>
      )}
      <textarea
        disabled={state === "sending"}
        id="message"
        className={styles.composerInput}
        value={text}
        maxLength={MAX}
        rows={4}
        onFocus={insertTopic}
        onChange={(event) => {
          if (state === "error") {
            // An edited retry is a new message. A prior request may have committed.
            setText(event.target.value, true);
            setState("idle");
          } else setText(event.target.value);
          setSave("");
        }}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            void send();
          }
        }}
        placeholder="Write a follow-up, ask a question, or share an update…"
        aria-describedby="composer-hint"
      />
      <small role="status">
        {save}
        {conflict && (
          <button
            type="button"
            onClick={() => {
              setText(text, true);
              setConflict(false);
              router.refresh();
            }}
          >
            Keep mine as a separate draft
          </button>
        )}
        {save === "Draft not saved" && (
          <button type="button" onClick={() => retrySave((n) => n + 1)}>
            {" "}
            · Retry save
          </button>
        )}
      </small>
      <div className={styles.composerFoot}>
        <span className={styles.composerHint} id="composer-hint">
          {state === "error"
            ? "Send unconfirmed. Your text is still here."
            : "Ctrl/⌘ + Enter to send · replies appear here"}
        </span>
        <button
          type="button"
          className={styles.primary}
          onClick={() => void send()}
          disabled={!canSend || conflict}
        >
          {state === "sending" ? "Sending…" : "Send message"}
        </button>
      </div>
      {state === "error" ? (
        <p className={styles.composerError} role="alert">
          Delivery unconfirmed. Retry the same message to check whether it was
          saved.
        </p>
      ) : null}
    </div>
  );
}
