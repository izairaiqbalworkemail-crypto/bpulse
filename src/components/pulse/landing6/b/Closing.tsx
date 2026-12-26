"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { thankYouPath } from "@/lib/intake/thank-you";
import { Arrow } from "./bits";
import type { ClosingData } from "./data";
import s from "./Closing.module.css";

const failed =
  "We could not confirm that your message was saved. Your draft is still here. Please try again or email us.";

/**
 * Episode 9. Four questions on the left; on the right the free project
 * review. The form posts to the site's enquiry endpoint with the same payload
 * and checks as the homepage enquiry, and moves on only when the server
 * confirms the note was stored.
 */
export function Closing({ data }: { data: ClosingData }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const pending = useRef(false);
  const attempt = useRef<{ body: string; id: string } | null>(null);
  const trap = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a complete email address so we can reply.");
      return;
    }
    if (message.trim().length < 12) {
      setError("Tell us a little more. One sentence is enough.");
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
        message: message.trim(),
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
    <div className={s.closing}>
      <div className={s.faq}>
        {data.faq.map((item, index) => (
          <details key={item.question} name="l5-faq" open={index === 0} className={s.item}>
            <summary>
              <span>{item.question}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10" />
                <path d="M8 3v10" />
              </svg>
            </summary>
            <p>{item.answer}</p>
          </details>
        ))}
        <div className={s.after}>
          <p className={s.afterLabel}>After you send it</p>
          <ol>
            {data.review.after.map((step) => (
              <li key={step}>
                <i aria-hidden="true" />
                {step}
              </li>
            ))}
          </ol>
          <p className={s.pledge}>{data.review.pledge}</p>
        </div>
      </div>

      <div id="review-form" className={s.panel}>
        <span className={s.plate} aria-hidden="true" />
        <p className={s.kicker}>
          <i aria-hidden="true" />
          Free project review
        </p>
        <h3 className={s.title}>
          A written reply in {data.review.meter.toLowerCase()}.
        </h3>
        <p className={s.what}>
          {data.review.what}
        </p>

        <form noValidate method="post" action="/api/contact" onSubmit={submit} aria-busy={sending} className={s.form}>
          <div className={s.field}>
            <label htmlFor="l5-email">Your email</label>
            <input
              id="l5-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={sending}
              value={email}
              placeholder="you@company.com"
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className={s.field}>
            <label htmlFor="l5-note">What are you building, or what is stuck?</label>
            <textarea
              id="l5-note"
              name="message"
              rows={3}
              required
              disabled={sending}
              value={message}
              placeholder="A few sentences are enough. No repository or budget needed."
              onChange={(event) => setMessage(event.target.value)}
            />
          </div>
          <label className={s.consent}>
            <input type="checkbox" required disabled={sending} checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>
              You may store this message and reply to me by email. <Link href="/legal">Privacy</Link>
            </span>
          </label>
          <div className="bp-form-trap" aria-hidden="true">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" ref={trap} />
            </label>
          </div>
          {error ? (
            <p role="alert" className={s.error}>
              {error}
            </p>
          ) : null}
          <button type="submit" className={s.send} disabled={sending}>
            {sending ? "Sending…" : data.primary.label}
            <Arrow />
          </button>
        </form>

        <p className={s.alt}>
          <span>Prefer to talk first?</span>
          <a
            href={data.call.href}
            {...(data.call.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {data.call.label}
          </a>
          <a href={`mailto:${data.email}`}>{data.email}</a>
        </p>
      </div>
    </div>
  );
}
