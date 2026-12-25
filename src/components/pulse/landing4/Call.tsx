"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { brand } from "@/config/brand";
import type { EnquiryOrigin } from "@/lib/intake/origin";
import { thankYouPath } from "@/lib/intake/thank-you";
import { Arrow, Rv } from "./bits";
import l from "./l4.module.css";
import s from "./Call.module.css";

const failed =
  "We could not confirm that your message was saved. Your draft is still here. Please try again or email us.";

/**
 * The request for a call. It posts to the same endpoint, with the same
 * payload, as the homepage enquiry, and moves on only when the server
 * confirms the note was stored.
 */
export function Call({ goal, need, origin }: { goal: string; need: string; origin: EnquiryOrigin }) {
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
        origin,
        goal,
        need,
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
      const data = await response.json();
      if (
        !response.ok ||
        data?.ok !== true ||
        typeof data.id !== "string" ||
        !data.id.trim() ||
        !["database", "cache", "local"].includes(data.stored) ||
        typeof data.emailed !== "boolean"
      ) {
        setError(failed);
        return;
      }
      attempt.current = null;
      router.push(thankYouPath(data.id));
    } catch {
      setError(failed);
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <section id="call" tabIndex={-1} className={`${l.sec} ${s.call}`} aria-labelledby="l4-call-title">
      <span className={s.field} aria-hidden />
      <div className={`${l.shell} ${s.grid}`}>
        <Rv className={s.words}>
          <h2 id="l4-call-title" className={l.h2}>
            Book a <em>call.</em>
          </h2>
          <p className={l.lede}>An engineer replies by email within one business day.</p>
          <a className={s.mail} href={"mailto:" + brand.contact.email}>
            {brand.contact.email}
          </a>
        </Rv>
        <Rv delay={120} className={s.panel}>
          <form noValidate method="post" action="/api/contact" onSubmit={submit} aria-busy={sending} className={s.form}>
            <label htmlFor="l4-email">Your email</label>
            <input
              id="l4-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={sending}
              value={email}
              placeholder="you@company.com"
              onChange={(event) => setEmail(event.target.value)}
            />
            <label htmlFor="l4-note">What are you building?</label>
            <textarea
              id="l4-note"
              name="message"
              rows={2}
              required
              disabled={sending}
              value={message}
              placeholder="One line is enough."
              onChange={(event) => setMessage(event.target.value)}
            />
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
            <div className="bp-form-trap" aria-hidden="true">
              <label>
                Website
                <input type="text" name="website" tabIndex={-1} autoComplete="off" ref={trap} />
              </label>
            </div>
            {error && (
              <p role="alert" className={s.error}>
                {error}
              </p>
            )}
            <button type="submit" className={`${l.book} ${s.send}`} disabled={sending}>
              {sending ? "Sending…" : "Book a call"}
              <i aria-hidden>
                <Arrow />
              </i>
            </button>
          </form>
        </Rv>
      </div>
    </section>
  );
}
