"use client";

import { useState } from "react";

/**
 * The internal lead form for one enquiry.
 *
 * Studio-side only. Nothing this writes is visible to the client workspace: the
 * fields live in `submission_lead`, and the workspace reads `submissions` with
 * four safe columns.
 */
const qualifications = ["unqualified", "contacted", "qualified", "disqualified"] as const;
const proposals = ["none", "draft", "sent", "accepted", "declined"] as const;

export type LeadValues = {
  owner: string;
  qualification: string;
  nextAction: string;
  nextActionAt: string;
  firstResponseAt: string;
  proposalStatus: string;
  internalNotes: string;
};

type Props = {
  submissionId: string;
  initial: LeadValues;
};

/** A datetime-local input needs `YYYY-MM-DDTHH:mm`, not a full ISO instant. */
function toLocal(value: string): string {
  return value ? value.replace("Z", "").slice(0, 16) : "";
}

/** And the input value needs a real instant when it is sent back. */
function toInstant(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function LeadEditor({ submissionId, initial }: Readonly<Props>) {
  const [form, setForm] = useState<LeadValues>(initial);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");

  function set<K extends keyof LeadValues>(key: K, value: LeadValues[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setPending(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: submissionId,
          owner: form.owner,
          qualification: form.qualification,
          nextAction: form.nextAction,
          nextActionAt: toInstant(form.nextActionAt),
          firstResponseAt: toInstant(form.firstResponseAt),
          proposalStatus: form.proposalStatus,
          internalNotes: form.internalNotes,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Lead update failed.");
      setNotice("Saved");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Lead update failed.");
    } finally {
      setPending(false);
    }
  }

  const field = "font-plex-sans text-[13px] w-full border-b border-ink/25 bg-transparent py-1.5 text-ink outline-none focus:border-ink";
  const label = "font-plex-mono text-[10px] uppercase tracking-[0.1em] text-quill/60";

  return (
    <div className="mt-3 border-y border-ink/20 py-4">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className={label}>Owner</span>
          <input className={field} value={form.owner} maxLength={120} onChange={(event) => set("owner", event.target.value)} placeholder="unassigned" />
        </label>

        <label className="block">
          <span className={label}>Qualification</span>
          <select className={field} value={form.qualification} onChange={(event) => set("qualification", event.target.value)}>
            <option value="">not set</option>
            {qualifications.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={label}>Next action</span>
          <input className={field} value={form.nextAction} maxLength={300} onChange={(event) => set("nextAction", event.target.value)} placeholder="none" />
        </label>

        <label className="block">
          <span className={label}>Next action date</span>
          <input className={field} type="datetime-local" value={toLocal(form.nextActionAt)} onChange={(event) => set("nextActionAt", event.target.value)} />
        </label>

        <label className="block">
          <span className={label}>First response sent</span>
          <input className={field} type="datetime-local" value={toLocal(form.firstResponseAt)} onChange={(event) => set("firstResponseAt", event.target.value)} />
        </label>

        <label className="block">
          <span className={label}>Proposal</span>
          <select className={field} value={form.proposalStatus} onChange={(event) => set("proposalStatus", event.target.value)}>
            {proposals.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="mt-4 block">
        <span className={label}>Internal notes</span>
        <textarea
          className={`${field} min-h-[4.5rem] resize-y`}
          value={form.internalNotes}
          maxLength={4000}
          onChange={(event) => set("internalNotes", event.target.value)}
          placeholder="Studio-side only. Never visible to the client."
        />
      </label>

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => void save()}
          disabled={pending}
          className="bp-btn bp-btn-pulse disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save lead"}
        </button>
        <span className="font-plex-mono text-[11px] text-quill/60" role="status" aria-live="polite">
          {notice}
        </span>
      </div>
    </div>
  );
}