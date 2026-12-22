"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { brand } from "@/config/brand";

type State =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; id: string; emailed: boolean }
  | { kind: "failed"; message: string };

/**
 * The closing section and the one form on the page. It posts to the same
 * enquiry endpoint as the rest of the site. "Received" is only ever shown
 * when the server has answered that it stored the message; anything else
 * leaves the words in the box and offers the email address instead.
 */
export function Enquiry() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [trap, setTrap] = useState("");
  const requestId = useRef<string | null>(null);
  const ids = { message: useId(), email: useId(), name: useId(), error: useId() };

  const sending = state.kind === "sending";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (message.trim().length < 12) {
      setState({ kind: "failed", message: "Tell us a little more. A sentence or two is enough." });
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setState({ kind: "failed", message: "That email address does not look complete." });
      return;
    }
    if (!consent) {
      setState({ kind: "failed", message: "Please tick the box so we may reply to you." });
      return;
    }

    requestId.current ??= crypto.randomUUID();
    setState({ kind: "sending" });
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "project-enquiry",
          source: "home",
          website: trap,
          requestId: requestId.current,
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          consent,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        id?: string;
        emailed?: boolean;
        error?: string;
      } | null;
      if (!response.ok || !data?.ok || !data.id) {
        setState({
          kind: "failed",
          message:
            data?.error === "too many requests, try again shortly"
              ? "Too many attempts from this connection. Give it a minute, or email us."
              : "That did not go through, and nothing was sent. Your words are still in the box.",
        });
        return;
      }
      setState({ kind: "sent", id: data.id, emailed: Boolean(data.emailed) });
    } catch {
      setState({
        kind: "failed",
        message: "We could not reach the server, so nothing was sent. Your words are still in the box.",
      });
    }
  }

  return (
    <div className="bp-under-mist">
    <section id="start" className="bp-enquiry bp-sheet bp-sheet-ink" aria-labelledby="bp-enquiry-title">
      <div className="bp-shell bp-enquiry-inner">
        <div>
          <p className="bp-label">Start a project</p>
          <h2 id="bp-enquiry-title" className="bp-enquiry-title">
            Tell us what you&rsquo;re building.
          </h2>
          <ul className="bp-enquiry-points">
            <li>A named engineer replies within one business day.</li>
            <li>The first read is free and does not ask for a meeting.</li>
            <li>Every price is published before you commit to anything.</li>
          </ul>
          <p className="bp-enquiry-alt">
            Prefer a guided start? <Link href="/start">Six questions, and a written brief</Link>
            {" · "}
            <a href={`mailto:${brand.contact.email}`}>{brand.contact.email}</a>
          </p>
        </div>

        {state.kind === "sent" ? (
          <div className="bp-enquiry-done" role="status">
            <p className="bp-enquiry-done-title">Received. Thank you{name.trim() ? `, ${name.trim().split(" ")[0]}` : ""}.</p>
            <p>
              Your message is stored with us under reference{" "}
              <span className="bp-enquiry-ref">{state.id.slice(0, 8)}</span>. A named engineer
              will reply to {email.trim()} within one business day.
            </p>
            <p>
              Want to add detail in the meantime?{" "}
              <Link href="/start">Answer six short questions</Link> and we will have a brief
              ready when we write back.
            </p>
          </div>
        ) : (
          <form className="bp-form" onSubmit={submit} noValidate>
            <div className="bp-form-field">
            <label htmlFor={ids.message} className="bp-form-label">
              What are you building, or what needs solving?
            </label>
            <textarea
              id={ids.message}
              className="bp-form-text"
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="A product idea, an existing app, a problem nobody has cracked…"
              aria-describedby={state.kind === "failed" ? ids.error : undefined}
              required
            />
            </div>

            <div className="bp-form-row">
              <div className="bp-form-field">
                <label htmlFor={ids.email} className="bp-form-label">
                  Where should we reply?
                </label>
                <input
                  id={ids.email}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className="bp-form-input"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  required
                />
              </div>
              <div className="bp-form-field">
                <label htmlFor={ids.name} className="bp-form-label">
                  Your name <span>(optional)</span>
                </label>
                <input
                  id={ids.name}
                  type="text"
                  autoComplete="name"
                  className="bp-form-input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
            </div>

            {/* Left empty by people. Filled by scripts. */}
            <div className="bp-form-trap" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={trap}
                  onChange={(event) => setTrap(event.target.value)}
                />
              </label>
            </div>

            <label className="bp-form-consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              <span>
                You may store this message and reply to me by email.{" "}
                <Link href="/legal/privacy-policy">Privacy</Link>
              </span>
            </label>

            <div className="bp-form-send">
              <button type="submit" className="bp-btn bp-btn-pulse" disabled={sending}>
                {sending ? "Sending…" : "Send to the studio"}
                <span className="bp-btn-arrow" aria-hidden="true">
                  →
                </span>
              </button>
              <p className="bp-form-note">Nothing is sent until you press the button.</p>
            </div>

            {state.kind === "failed" ? (
              <p id={ids.error} className="bp-form-error" role="alert">
                {state.message}{" "}
                <a href={`mailto:${brand.contact.email}`}>{brand.contact.email}</a>
              </p>
            ) : null}
          </form>
        )}

      </div>
    </section>
    </div>
  );
}
