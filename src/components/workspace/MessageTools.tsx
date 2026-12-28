"use client";
import { useState, useTransition } from "react";
import { markMessage } from "@/lib/workspace/mailbox-actions";
import s from "./Mailbox.module.css";
export function MessageTools({
  id,
  saved,
  acknowledged,
  studio,
}: {
  id: string;
  saved: boolean;
  acknowledged: boolean;
  studio: boolean;
}) {
  const [marks, set] = useState({ saved, acknowledged });
  const [failed, error] = useState(false);
  const [pending, start] = useTransition();
  function toggle(kind: keyof typeof marks) {
    error(false);
    start(async () => {
      const value = !marks[kind];
      if (await markMessage(id, kind, value).catch(() => false))
        set({ ...marks, [kind]: value });
      else error(true);
    });
  }
  return (
    <div className={s.messageTools}>
      <button
        type="button"
        onClick={() => {
          window.dispatchEvent(
            new CustomEvent("workspace:reply", { detail: id })
          );
          document.getElementById("message")?.focus();
        }}
      >
        Reply
      </button>
      <button
        type="button"
        disabled={pending}
        aria-pressed={marks.saved}
        onClick={() => toggle("saved")}
      >
        {marks.saved ? "Saved" : "Save"}
      </button>
      {studio && (
        <button
          type="button"
          disabled={pending}
          aria-pressed={marks.acknowledged}
          onClick={() => toggle("acknowledged")}
        >
          {marks.acknowledged ? "Acknowledged" : "Acknowledge"}
        </button>
      )}
      {failed && <span role="alert">Couldn’t save. Try again.</span>}
    </div>
  );
}
