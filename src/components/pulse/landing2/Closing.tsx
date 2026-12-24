"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { brand } from "@/config/brand";
import type { EnquiryOrigin } from "@/lib/intake/origin";
import { thankYouPath } from "@/lib/intake/thank-you";
import { Reveal } from "./bits";
import { PRIMARY_ACTION } from "./journeys";
import { useHydrated } from "./motion";
import shared from "./landing.module.css";
import s from "./Closing.module.css";

type Receipt = { id: string; emailed: boolean };

const failed =
  "We could not confirm that your message was saved. Your draft is still here. Please try again or email us.";

/**
 * The free project review. Posts to the same endpoint, with the same payload,
 * as the homepage enquiry, and shows a receipt only when the server confirms
 * the note was stored.
 */
export function Closing({
  goal,
  need,
  origin,
  prompt,
  placeholder,
}: {
  goal: string;
  need: string;
  origin: EnquiryOrigin;
  prompt: string;
  placeholder: string;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const pending = useRef(false);
  const attempt = useRef<{ body: string; id: string } | null>(null);
  const trap = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (message.trim().length < 12) {
      setError("Tell us a little more. A sentence or two is enough.");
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
      setReceipt({ id: data.id, emailed: data.emailed });
      router.push(thankYouPath(data.id));
      attempt.current = null;
      setMessage("");
      setEmail("");
      setConsent(false);
    } catch {
      setError(failed);
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <section id="start" tabIndex={-1} className={`${shared.section} ${s.band}`} aria-labelledby="l2-start-title">
      <svg className={s.rings} viewBox="0 0 600 600" aria-hidden>
        <circle cx="300" cy="300" r="298" />
        <circle cx="300" cy="300" r="212" />
        <circle cx="300" cy="300" r="126" className={s.solid} />
      </svg>
      <div className={`${shared.shell} ${s.layout}`}>
        <Reveal as="header" className={`${shared.head} ${s.head}`}>
          <h2 id="l2-start-title" className={shared.h2}>
            Tell us what is <em>stuck.</em>
          </h2>
          <p className={shared.lede}>
            A few sentences are enough. An engineer replies by email within one business day.
          </p>
          <a className={s.mail} href={"mailto:" + brand.contact.email}>
            {brand.contact.email}
          </a>
        </Reveal>

        <Reveal delay={120} className={s.panel}>
          {receipt ? (
            <div role="status" className={s.receipt}>
              <svg viewBox="0 0 64 64" aria-hidden>
                <circle cx="32" cy="32" r="30" />
                <path d="m20 33 8 8 16-18" />
              </svg>
              <h3>Your note is saved.</h3>
              <p>
                {receipt.emailed
                  ? "The studio has been notified by email."
                  : "No email notification reached the studio. To be sure of a reply, send your reference to " +
                    brand.contact.email +
                    "."}
              </p>
              <p>
                Reference <code>{receipt.id}</code>
              </p>
              <button type="button" onClick={() => setReceipt(null)}>
                Write another note
              </button>
            </div>
          ) : (
            <form noValidate method="post" action="/api/contact" onSubmit={submit} aria-busy={sending} className={s.form}>
              <label htmlFor="l2-note">{prompt}</label>
              <textarea
                id="l2-note"
                name="message"
                rows={5}
                required
                value={message}
                placeholder={placeholder}
                onChange={(event) => setMessage(event.target.value)}
                aria-describedby="l2-note-tip"
              />
              <p id="l2-note-tip" className={s.tip}>
                Leave out credentials and private customer data.
              </p>
              <label htmlFor="l2-reply">Where should we reply?</label>
              <input
                id="l2-reply"
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={sending}
                value={email}
                placeholder="you@company.com"
                onChange={(event) => setEmail(event.target.value)}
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
              <button type="submit" className={`${shared.cta} ${s.send}`} disabled={sending || !hydrated}>
                <span>{sending ? "Sending…" : PRIMARY_ACTION}</span>
                <i aria-hidden>
                  <svg viewBox="0 0 20 20">
                    <path d="M3 10h14m-6-6 6 6-6 6" />
                  </svg>
                </i>
              </button>
              <noscript>
                <p className={s.tip}>This form needs JavaScript. You can email us at {brand.contact.email} instead.</p>
              </noscript>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
