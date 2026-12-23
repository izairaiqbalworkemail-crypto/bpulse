import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { brand } from "@/config/brand";
import { capabilities, needs } from "@/content/capabilities";
import { getProject } from "@/content/projects";
import { getSpecialist, introductionFor } from "@/content/specialists";
import { missionBySlug } from "@/content/missions";
import type { EnquiryOrigin } from "@/lib/intake/origin";
import { homePaths, type HomePath, type NextStep } from "./homePaths";
import { chooseNeed, setReference } from "./useHomePath";
import s from "./Landing.module.css";

type Receipt = {
  id: string;
  stored: "local" | "cache" | "database";
  emailed: boolean;
};
const fallback =
  "We couldn’t confirm that your message was saved. Your draft is here. Please retry or email us directly.";

function Saved({
  receipt,
  onReset,
}: {
  receipt: Receipt;
  onReset: () => void;
}) {
  const { stored, emailed, id } = receipt;
  return (
    <div role="status" className={s.receipt}>
      <h3>
        {stored === "cache"
          ? "Previously saved"
          : stored === "local"
            ? "Saved locally on this server"
            : "Enquiry saved"}
      </h3>
      <p>
        {stored === "cache"
          ? "This reference already exists. We can’t confirm email delivery."
          : emailed
            ? "The email service accepted the notification for the studio."
            : "No email notification was sent to the studio."}
      </p>
      {!emailed && (
        <p>
          For a direct reply, send your note and reference to{" "}
          <a className={s.textLink} href={"mailto:" + brand.contact.email}>
            {brand.contact.email}
          </a>
          .
        </p>
      )}
      <p>
        Reference <code>{id}</code>
      </p>
      <button className={s.textLink} type="button" onClick={onReset}>
        Write another enquiry →
      </button>
    </div>
  );
}

export function Enquiry({
  path,
  goal,
  origin,
}: {
  path: NextStep;
  goal: HomePath;
  origin: EnquiryOrigin;
}) {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [sending, setSending] = useState(false);
  const pending = useRef(false);
  const attempt = useRef<{ body: string; id: string } | null>(null);
  const trap = useRef<HTMLInputElement>(null);
  const person = origin.person ? getSpecialist(origin.person) : null;
  const project = origin.project ? getProject(origin.project) : null;
  const capability = capabilities.find((c) => c.id === origin.capability);
  const mission = origin.mission ? missionBySlug(origin.mission) : null;
  const brief = new URL(path.brief, brand.url);
  for (const [key, value] of Object.entries(origin))
    if (value) brief.searchParams.set(key, value);

  function go(next: number) {
    setError("");
    setStep(next);
    requestAnimationFrame(() =>
      document.getElementById(next === 1 ? "bp-note" : "bp-reply")?.focus()
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (message.trim().length < 12) {
      setError("Tell us a little more. A sentence or two is enough.");
      return;
    }
    if (step === 1) {
      go(2);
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
        goal: goal.id,
        need: path.need.id,
        website: trap.current?.value ?? "",
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        consent,
      };
      const body = JSON.stringify(payload);
      if (attempt.current?.body !== body)
        attempt.current = { body, id: crypto.randomUUID() };
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, requestId: attempt.current.id }),
      });
      if (response.status === 429) {
        setError(
          "Too many attempts. Wait a minute before trying again, or email us."
        );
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
        setError(fallback);
        return;
      }
      setReceipt({ id: data.id, stored: data.stored, emailed: data.emailed });
      attempt.current = null;
      setName("");
      setMessage("");
      setEmail("");
      setConsent(false);
    } catch {
      setError(fallback);
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <section
      id="start"
      aria-labelledby="bp-enquiry-title"
      tabIndex={-1}
      className={`${s.section} ${s.contact}`}
    >
      <div className={"bp-shell " + s.conversation}>
        <div className={s.invite}>
          <h2 id="bp-enquiry-title" className={s.title}>
            {path.need.id === "new-product" ? <>Tell us about <span>your idea.</span></> : <>What would you <span>like to change?</span></>}
          </h2>
          <p>
            A few sentences are enough. An engineer will email you a practical
            first step within one business day. No meeting required.
          </p>
          <div className={s.context}>
            <label>
              Project goal
              <select
                aria-label="Project goal"
                disabled={sending}
                value={path.need.id}
                onChange={(e) => chooseNeed(e.target.value)}
              >
                {homePaths.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
                {needs
                  .filter((n) => !homePaths.some((item) => item.id === n.id))
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.need}
                    </option>
                  ))}
              </select>
            </label>
            <p>
              Capability <b>{capability?.need}</b>
            </p>
            {mission && (
              <p>
                Engagement <b>{mission.name}</b>
              </p>
            )}
            {project && (
              <p>
                Project reference{" "}
                <button
                  type="button"
                  disabled={sending}
                  aria-label={"Remove " + project.name}
                  onClick={() => setReference({ project: undefined })}
                >
                  {project.name} ×
                </button>
              </p>
            )}
            {person && (
              <>
                <p>
                  Profile{" "}
                  <button
                    type="button"
                    disabled={sending}
                    aria-label={"Remove " + person.name}
                    onClick={() => setReference({ person: undefined })}
                  >
                    {person.name} ×
                  </button>
                </p>
                <small>{introductionFor(person)}</small>
              </>
            )}
          </div>
        </div>
        <div>
          {receipt ? (
            <Saved
              receipt={receipt}
              onReset={() => {
                setReceipt(null);
                go(1);
              }}
            />
          ) : (
            <form
              noValidate
              className={s.form}
              onSubmit={submit}
              aria-busy={sending}
            >
              <div className={s.progress}>
                <span>Free project review</span>
                <span>0{step} / 02</span>
              </div>
              {step === 1 ? (
                <div className={s.question}>
                  <label htmlFor="bp-note">{path.prompt}</label>
                  <textarea
                    id="bp-note"
                    rows={5}
                    className="bp-form-text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={path.placeholder}
                    required
                    aria-describedby="bp-note-tip"
                  />
                  <small id="bp-note-tip">
                    Leave out credentials and private customer data.
                  </small>
                </div>
              ) : (
                <div className={s.question}>
                  <div className={s.quote}>
                    <p>{message}</p>
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => go(1)}
                    >
                      Edit
                    </button>
                  </div>
                  <label htmlFor="bp-reply">Where should we reply?</label>
                  <div className="bp-form-row">
                    <input
                      className="bp-form-input"
                      type="email"
                      id="bp-reply"
                      autoComplete="email"
                      placeholder="you@company.com"
                      required
                      disabled={sending}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <input
                      className="bp-form-input"
                      type="text"
                      aria-label="Your name (optional)"
                      placeholder="Your name (optional)"
                      autoComplete="name"
                      value={name}
                      disabled={sending}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <label className="bp-form-consent">
                    <input
                      type="checkbox"
                      required
                      disabled={sending}
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    <span>
                      You may store this message and reply to me by email.{" "}
                      <Link href="/legal">Privacy</Link>
                    </span>
                  </label>
                </div>
              )}
              <div className="bp-form-trap" aria-hidden="true">
                <label>
                  Website
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    ref={trap}
                  />
                </label>
              </div>
              {error && (
                <p role="alert" className="bp-form-error">
                  {error}
                </p>
              )}
              <div className={s.submit}>
                {step === 2 ? (
                  <button
                    type="button"
                    onClick={() => go(1)}
                    disabled={sending}
                  >
                    ← Back
                  </button>
                ) : (
                  <span>Next · Contact details</span>
                )}
                <button
                  className="bp-btn bp-btn-pulse"
                  type="submit"
                  disabled={sending}
                >
                  {sending
                    ? "Sending…"
                    : step === 1
                      ? "Continue"
                      : "Request my review"}{" "}
                  <span aria-hidden>→</span>
                </button>
              </div>
            </form>
          )}
          <div className={s.alternatives}>
            <Link href={brief.pathname + brief.search}>
              Build a detailed brief ↗
            </Link>
            <a href={"mailto:" + brand.contact.email}>{brand.contact.email}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
