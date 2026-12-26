"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { thankYouPath } from "@/lib/intake/thank-you";
import s from "./ReadForm.module.css";

const failed =
  "We could not confirm that your message was saved. Your draft is still here. Please try again or email us.";

/**
 * The page's one action. Step one is a single field; step two asks, in the
 * same place, for the address to reply to and the consent the enquiry
 * endpoint requires. It posts the same payload as the homepage enquiry and
 * moves on only when the server confirms the note was stored. Without
 * scripts the form is a plain link to /read.
 */
export function ReadForm({
  id,
  tone,
  promise,
  children,
}: {
  id: string;
  tone: "blue" | "ink" | "solid";
  promise: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [about, setAbout] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const pending = useRef(false);
  const attempt = useRef<{ body: string; id: string } | null>(null);
  const trap = useRef<HTMLInputElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const aboutField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === 2) emailField.current?.focus({ preventScroll: true });
  }, [step]);

  function back() {
    setError("");
    setStep(1);
    requestAnimationFrame(() => aboutField.current?.focus({ preventScroll: true }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const typed = about.trim();
    if (step === 1) {
      if (typed.length < 4) {
        setError("Paste a website address, or describe the idea in a line.");
        aboutField.current?.focus({ preventScroll: true });
        return;
      }
      setError("");
      setStep(2);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a complete email address so we can reply.");
      return;
    }
    if (!consent) {
      setError("Please confirm we can store your note and reply by email.");
      return;
    }
    pending.current = true;
    setSending(true);
    setError("");
    try {
      const payload = {
        type: "project-enquiry",
        source: "home",
        origin: {},
        goal: "",
        need: "",
        website: trap.current?.value ?? "",
        name: "",
        email: email.trim(),
        message: `${typed}\n\nSent from the homepage as a request for a free read.`,
        consent,
      };
      const body = JSON.stringify(payload);
      if (attempt.current?.body !== body) attempt.current = { body, id: crypto.randomUUID() };
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, requestId: attempt.current.id }),
      });
      if (response.status === 429) {
        setError("Too many attempts. Wait a minute before trying again, or email us.");
        return;
      }
      const result = await response.json();
      if (
        !response.ok ||
        result?.ok !== true ||
        typeof result.id !== "string" ||
        !result.id.trim() ||
        !["database", "cache", "local"].includes(result.stored) ||
        typeof result.emailed !== "boolean"
      ) {
        setError(failed);
        return;
      }
      attempt.current = null;
      router.push(thankYouPath(result.id));
    } catch {
      setError(failed);
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <form
      noValidate
      method="get"
      action="/read"
      onSubmit={submit}
      aria-busy={sending}
      className={s.form}
      data-tone={tone}
      data-step={step}
    >
      <div className={s.box}>
        {step === 1 ? (
          <label key="about" className={s.field}>
            <span>Your site, or the idea</span>
            <input
              ref={aboutField}
              id={`${id}-about`}
              name="about"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={600}
              value={about}
              placeholder="yourproduct.com, or one line about the idea"
              onChange={(event) => setAbout(event.target.value)}
            />
          </label>
        ) : (
          <label key="email" className={s.field}>
            <span>Where should the engineer reply?</span>
            <input
              ref={emailField}
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={sending}
              value={email}
              placeholder="you@company.com"
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
        )}
        <button type="submit" className={s.send} disabled={sending}>
          <span>{sending ? "Sending…" : "Get my free read"}</span>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10h12M11 5l5 5-5 5" />
          </svg>
        </button>
      </div>

      <div className={s.under}>
        {step === 1 ? (
          <p key="promise" className={s.promise}>
            {children}
            <span>{promise}</span>
          </p>
        ) : (
          <div key="consent" className={s.second}>
            <label className={s.consent}>
              <input
                type="checkbox"
                required
                disabled={sending}
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              <span>
                You may store this message and reply to me by email. <Link href="/legal">Privacy</Link>
              </span>
            </label>
            <p className={s.about}>
              <span>About: {about.trim()}</span>
              <button type="button" onClick={back} disabled={sending}>
                Change
              </button>
            </p>
          </div>
        )}
        {error ? (
          <p role="alert" className={s.error}>
            {error}
          </p>
        ) : null}
      </div>

      <div className="bp-form-trap" aria-hidden="true">
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" ref={trap} />
        </label>
      </div>
    </form>
  );
}
