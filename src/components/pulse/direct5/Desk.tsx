"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PressButton, dismissKeyboard } from "@/components/PressButton";
import { DocketReview } from "@/components/intake/docket/Docket";
import { SubmissionSuccess } from "@/components/intake/SubmissionSuccess";
import { BRIEF_LABEL, getDirectScript } from "@/content/direct-scripts";
import { getSpecialist } from "@/content/specialists";
import { fieldComplete, nextOpen, visibleFields } from "@/lib/conversation/script";
import {
  clearDesk,
  emptyDesk,
  loadDesk,
  saveDesk,
  subscribeDesk,
} from "@/lib/conversation/persist";
import { readMatchBrief } from "@/lib/match/session";
import type { Answers, Field } from "@/lib/conversation/types";
import { firstName } from "@/lib/lot-trace";
import { thankYouPath } from "@/lib/intake/thank-you";
import { track } from "@/lib/analytics/public";
import s from "./direct5.module.css";

/*
  The enquiry form for one person, in the direct5 presentation. The questions,
  the validation, the saved draft, the request and the success rule are the
  ones in components/direct/DirectDesk.tsx, unchanged: same script, same
  fields, same POST to /api/contact, and success only after the server says ok.
*/

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function labelOf(field: Field, value: string) {
  const chip = field.chips?.find((item) => item.id === value);
  return chip?.label ?? value;
}

function displayValue(field: Field, answers: Answers) {
  if (field.kind === "identity") {
    return [answers.name, answers.email].filter(Boolean).join(" · ");
  }
  if (field.kind === "chips" || field.kind === "chips-text") {
    return [labelOf(field, answers[field.name] ?? ""), answers[`${field.name}Note`]]
      .filter(Boolean)
      .join(" · ");
  }
  return answers[field.name] ?? "";
}

function briefLabel(name: string) {
  return BRIEF_LABEL[name] ?? name;
}

function Review({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className={s.review}>
      {rows.map((row, i) => (
        <div key={row.label + i}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Desk({
  specialistId,
  pageSource,
  prompt,
}: Readonly<{
  specialistId: string;
  pageSource: string;
  /** A conversation starter from the person's public guide, if there is one. */
  prompt?: string;
}>) {
  const router = useRouter();
  const script = getDirectScript(specialistId);
  const stored = useSyncExternalStore(
    subscribeDesk,
    () => loadDesk(script.id),
    emptyDesk,
  );
  const answers = stored.answers;
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [record, setRecord] = useState<{
    answers: Answers;
    id: string;
    emailed: boolean;
  } | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const started = useRef(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const [requestId] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `direct-${Date.now()}`,
  );
  const visible = useMemo(() => visibleFields(script, answers), [script, answers]);
  const current = nextOpen(script, answers);
  const reviewing = !current;
  const filled = visible.filter((field) => fieldComplete(field, answers));
  const index = reviewing ? visible.length : filled.length + 1;

  useEffect(() => {
    if (answers.product) return;
    const brief = readMatchBrief().brief;
    if (!brief) return;
    saveDesk(script.id, {
      answers: { ...answers, product: brief },
      seen: stored.seen,
    });
  }, [answers, script.id, stored.seen]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (Object.keys(answers).length > 0) {
      track("intake.resumed", { surface: pageSource });
    }
    track("direct.started", { surface: pageSource, specialist: specialistId });
  }, [answers, pageSource, specialistId]);

  /* After the first step, the next field takes the cursor. */
  const currentName = current?.name;
  const currentKind = current?.kind;
  useEffect(() => {
    if (index <= 1) return;
    const node = currentKind === "identity" ? nameInput.current : area.current;
    if (!node) return;
    const id = window.setTimeout(() => node.focus({ preventScroll: true }), 20);
    return () => window.clearTimeout(id);
  }, [index, currentName, currentKind]);

  useEffect(() => {
    const node = area.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.max(node.scrollHeight, 132)}px`;
  }, [draft, currentName]);

  const person = getSpecialist(specialistId);
  const first = firstName(person.name);

  function write(partial: Answers) {
    saveDesk(script.id, {
      answers: { ...answers, ...partial },
      seen: stored.seen,
    });
    setDraft("");
    setNote("");
    setError(null);
  }

  function sendField(field: Field, value: string) {
    const trimmed = value.trim();
    if (field.required && !trimmed) {
      track("intake.error", { surface: pageSource, field: field.name });
      setError("Say something, even a short one.");
      return;
    }
    write({ [field.name]: trimmed });
  }

  function sendIdentity() {
    const name = draft.trim();
    const email = note.trim();
    if (!name) {
      track("intake.error", { surface: pageSource, field: "name" });
      setError("A first name is plenty.");
      return;
    }
    if (!EMAIL_RE.test(email)) {
      track("intake.error", { surface: pageSource, field: "email" });
      setError("That email looks off.");
      return;
    }
    write({ name, email });
  }

  function back() {
    const last = filled.at(-1);
    if (!last) return;
    dismissKeyboard();
    const next = { ...answers };
    delete next[last.name];
    if (last.kind === "identity") {
      delete next.name;
      delete next.email;
    }
    saveDesk(script.id, {
      answers: next,
      seen: stored.seen.filter((name) => name !== last.name),
    });
    setError(null);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "direct",
          source: pageSource,
          with: person.id,
          clientId: requestId,
          requestId,
          website: honeypot,
          ...answers,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        id?: string;
        emailed?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The note did not save.");
      }
      setRecord({ answers, id: data.id ?? requestId, emailed: Boolean(data.emailed) });
      router.push(thankYouPath(data.id ?? requestId));
      clearDesk(script.id);
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "It did not save.");
    } finally {
      setBusy(false);
    }
  }

  if (record) {
    const rows = visibleFields(script, record.answers).filter((field) =>
      fieldComplete(field, record.answers),
    );
    return (
      <div className={`${s.desk} docket`} id="write">
        <SubmissionSuccess
          heading="Your enquiry is saved."
          body={`You requested help with ${first}’s area of work. The studio will confirm who can help by email.`}
          referenceId={record.id}
          emailed={record.emailed}
        />
        <div className="mt-10">
          <DocketReview
            rows={rows.map((field) => ({
              label: briefLabel(field.kind === "identity" ? "email" : field.name),
              value: displayValue(field, record.answers),
            }))}
          />
        </div>
        <div className={s.deskBar}>
          <button type="button" onClick={() => window.print()} className={s.back}>
            Print this record
          </button>
          <Link href="/direct" className={s.back}>
            Choose another specialist
          </Link>
        </div>
      </div>
    );
  }

  const ask = reviewing ? "Review your enquiry" : (current?.ask ?? "Describe your project.");
  const of = visible.length;

  return (
    <div className={s.desk} id="write">
      <header className={s.deskHead}>
        <p className={s.deskKicker}>Project enquiry</p>
        <p className={s.deskCount} aria-label={`Step ${index} of ${of}`}>
          {index} of {of}
        </p>
      </header>
      <ol className={s.progress} aria-hidden="true">
        {Array.from({ length: of }, (_, i) => (
          <li key={i} data-on={i < index || undefined} />
        ))}
      </ol>

      <h2 className={s.deskAsk} key={ask}>
        {ask}
      </h2>

      <div className={s.deskBody} key={currentName ?? "review"}>
        {reviewing ? (
          <Review
            rows={visible.map((field) => ({
              label: briefLabel(field.kind === "identity" ? "email" : field.name),
              value: displayValue(field, answers),
            }))}
          />
        ) : current.kind === "chips" ? (
          <ul className={s.picks}>
            {(current.chips ?? []).map((option) => (
              <li key={option.id}>
                <PressButton
                  className={s.pick}
                  onPress={() => {
                    dismissKeyboard();
                    sendField(current, option.id);
                  }}
                >
                  {option.label}
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M4 10h12M11 5l5 5-5 5" />
                  </svg>
                </PressButton>
              </li>
            ))}
          </ul>
        ) : current.kind === "identity" ? (
          <div className={s.fields}>
            <label className={s.field}>
              <span>Name</span>
              <input
                ref={nameInput}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                autoComplete="name"
                enterKeyHint="send"
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
              />
            </label>
            <label className={s.field}>
              <span>Email</span>
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                type="email"
                autoComplete="email"
                enterKeyHint="send"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    sendIdentity();
                  }
                }}
              />
            </label>
          </div>
        ) : (
          <>
            <label className={s.field}>
              <span>Your answer</span>
              <textarea
                ref={area}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={current.placeholder}
                rows={3}
                enterKeyHint="send"
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendField(current, draft);
                  }
                }}
              />
            </label>
            {prompt && current.name === "product" && !draft ? (
              <button
                type="button"
                className={s.prompt}
                onClick={() => {
                  setDraft(prompt);
                  setError(null);
                  area.current?.focus();
                }}
              >
                <span>Start with</span>
                {prompt}
              </button>
            ) : null}
          </>
        )}
      </div>

      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}

      <div className={s.deskBar}>
        {filled.length > 0 ? (
          <PressButton onPress={back} className={s.back}>
            Back
          </PressButton>
        ) : (
          <span />
        )}
        {reviewing ? (
          <PressButton
            disabled={busy}
            className={s.send}
            onPress={() => {
              if (busy) return;
              dismissKeyboard();
              void submit();
            }}
          >
            {busy ? "Sending…" : "Send to the studio"}
          </PressButton>
        ) : current.kind === "chips" ? null : (
          <PressButton
            className={s.send}
            onPress={() =>
              current.kind === "identity" ? sendIdentity() : sendField(current, draft)
            }
          >
            Continue
          </PressButton>
        )}
      </div>

      <label className="sr-only" htmlFor={`${script.id}-website`}>
        Company site
      </label>
      <input
        id={`${script.id}-website`}
        name="website"
        value={honeypot}
        onChange={(event) => setHoneypot(event.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
      />
    </div>
  );
}

/** A slim phone action that returns to the form once it has scrolled away. */
export function WriteBar({ label }: { label: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const form = document.getElementById("write");
    if (!form || !("IntersectionObserver" in window)) return;
    const watch = new IntersectionObserver(([entry]) => setShown(!entry.isIntersecting));
    watch.observe(form);
    return () => watch.disconnect();
  }, []);
  return (
    <div className={s.bar} data-shown={shown || undefined}>
      <a href="#write" tabIndex={shown ? 0 : -1}>
        {label}
      </a>
    </div>
  );
}
