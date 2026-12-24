"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Referral } from "@/lib/intake/origin";
import type { Specialist } from "@/content/types";
import { thankYouPath } from "@/lib/intake/thank-you";
import { Portrait } from "@/components/pulse/Portrait";
import { track } from "@/lib/analytics/public";
import { TwoClocks } from "./TwoClocks";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldId = "build" | "name" | "email" | "consent" | "server";
type Problem = { field: FieldId; message: string };
type Done = { id: string; emailed: boolean };

type Props = {
  reader: Specialist;
  referral?: Referral;
  email: string;
  legalName: string;
  address: string;
  offset: string;
  offsetNote: string;
  /** The same lists the guided start uses. Labels are sent as written. */
  stages: readonly string[];
  timings: readonly string[];
  budgets: readonly string[];
};

function shortId(value: string) {
  return value.length > 12 ? value.slice(0, 12) : value;
}

/** "A prototype" reads as "a prototype" inside a sentence. "I do not…" stays. */
function inSentence(label: string) {
  if (/^I\b/.test(label)) return label;
  return label.charAt(0).toLowerCase() + label.slice(1);
}

function Choice({
  lead,
  options,
  value,
  onPick,
  sentence = true,
}: {
  lead: string;
  options: readonly string[];
  value: string | null;
  onPick: (next: string | null) => void;
  sentence?: boolean;
}) {
  const id = useId();
  return (
    <div className="bpk-say">
      <span id={id} className="bpk-say-lead">
        {lead}
      </span>
      <span
        role="group"
        aria-labelledby={id}
        className={value ? "bpk-opts has-pick" : "bpk-opts"}
      >
        {options.map((option) => {
          const on = value === option;
          return (
            <button
              key={option}
              type="button"
              className="bpk-opt"
              aria-pressed={on}
              onClick={() => onPick(on ? null : option)}
            >
              {sentence ? inSentence(option) : option}
            </button>
          );
        })}
      </span>
    </div>
  );
}

/**
 * The contact intake, written as one note to a named person. It posts what
 * the contact form has always posted (type "contact", name / email / build,
 * the same request id and trap field) to the same endpoint, plus three
 * optional answers the server already has columns for. Nothing on it
 * answers back: the slip beside the note is the visitor's own words, and
 * "received" appears only when the server returns a stored id.
 */
export function ProjectNote({
  reader,
  referral,
  email: studioEmail,
  legalName,
  address,
  offset,
  offsetNote,
  stages,
  timings,
  budgets,
}: Props) {
  const [build, setBuild] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [stage, setStage] = useState<string | null>(null);
  const [timing, setTiming] = useState<string | null>(null);
  const [budget, setBudget] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [sendInView, setSendInView] = useState(true);
  const [requestId] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `brief-${Date.now()}`,
  );

  const started = useRef(false);
  const router = useRouter();
  const buildRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const sendRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const ids = {
    form: useId(),
    build: useId(),
    name: useId(),
    email: useId(),
    consent: useId(),
    trap: useId(),
    error: useId(),
    hint: useId(),
  };

  const query = referral ? `?${new URLSearchParams(referral.origin)}` : "";
  const first = reader.name.split(" ")[0];

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    track("contact.started", { surface: "contact" });
  }, []);

  // A question becomes a draft only on the visitor's explicit request.
  // Consume once, in this tab, without putting the text into the address.
  const person = referral?.origin.person;
  useEffect(() => {
    const draft = new URLSearchParams(window.location.search).get("draft");
    if (!person || !draft || !/^[a-f0-9-]{36}$/.test(draft)) return;
    const key = "pulse-note-" + person + "-" + draft;
    const frame = requestAnimationFrame(() => {
      try {
        const note = sessionStorage.getItem(key);
        if (note) {
          sessionStorage.removeItem(key);
          setBuild((value) => value || note.slice(0, 2600));
        }
      } catch { /* Private browsing can disable tab storage. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [person]);

  /* A complaint about a field goes away once that field is touched again. */
  const clear = (field: FieldId) =>
    setProblem((current) =>
      current && (current.field === field || current.field === "server") ? null : current,
    );

  /* The writing area grows with the words. */
  useLayoutEffect(() => {
    const node = buildRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [build]);

  /* On a phone the send action follows the visitor until the real one shows. */
  useEffect(() => {
    const node = sendRef.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => setSendInView(entries.some((entry) => entry.isIntersecting)),
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [done]);

  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  function check(): Problem | null {
    if (!build.trim()) return { field: "build", message: "Say something, even a short one." };
    if (build.trim().length < 10) {
      return { field: "build", message: "A couple of lines. Enough to take it seriously." };
    }
    if (!name.trim()) return { field: "name", message: "A name, so we know who to write back to." };
    if (!email.trim()) return { field: "email", message: "An email, so we can reply." };
    if (!EMAIL_RE.test(email.trim())) return { field: "email", message: "That email looks off." };
    if (!consent) {
      return { field: "consent", message: "Please tick the box so we may reply to you." };
    }
    return null;
  }

  function focusField(field: FieldId) {
    const target =
      field === "build"
        ? buildRef.current
        : field === "name"
          ? nameRef.current
          : field === "email"
            ? emailRef.current
            : field === "consent"
              ? consentRef.current
              : null;
    target?.focus();
  }

  async function submit(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (busy) return;
    const found = check();
    if (found) {
      track("intake.error", { surface: "contact", field: found.field });
      setProblem(found);
      focusField(found.field);
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "contact",
          clientId: requestId,
          requestId,
          website: honeypot,
          with: "",
          source: "contact",
          origin: referral?.origin,
          name: name.trim(),
          email: email.trim(),
          build: build.trim(),
          ...(stage ? { state: stage } : {}),
          ...(timing ? { timeline: timing } : {}),
          ...(budget ? { budget } : {}),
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
        setProblem({
          field: "server",
          message:
            data?.error === "too many requests, try again shortly"
              ? "Too many attempts from this connection. Give it a minute, or email us."
              : "That did not go through, and nothing was sent. Your words are still in the box.",
        });
        return;
      }
      setDone({ id: data.id, emailed: Boolean(data.emailed) });
      router.push(thankYouPath(data.id));
    } catch {
      setProblem({
        field: "server",
        message: "We could not reach the server, so nothing was sent. Your words are still in the box.",
      });
    } finally {
      setBusy(false);
    }
  }

  function onBuildKey(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void submit();
    }
  }

  const errorFor = (field: FieldId) =>
    problem?.field === field ? (
      <p id={ids.error} className="bpk-error" role="alert">
        {problem.message}
        {field === "server" ? (
          <>
            {" "}
            <a href={`mailto:${studioEmail}`}>{studioEmail}</a>
          </>
        ) : null}
      </p>
    ) : null;

  const words = build.trim() ? build.trim().split(/\s+/).length : 0;
  const status = done ? "Received" : busy ? "Sending" : "Not sent yet";

  const slipRows: { label: string; value: string | null; empty: string }[] = [
    {
      label: "From",
      value: [name.trim(), email.trim()].filter(Boolean).join(" · ") || null,
      empty: "Your name and email",
    },
    { label: "Stage", value: stage, empty: "Skipped" },
    { label: "Timing", value: timing, empty: "Skipped" },
    { label: "Budget", value: budget, empty: "Skipped" },
  ];

  return (
    <div className="bpk-grid">
      <header className="bpk-head">
        <p className="bp-label">Contact</p>
        <h1 className="bp-page-title bpk-title">
          Tell us what you&rsquo;re <em>building.</em>
        </h1>
        <p className="bp-lede bpk-lede">
          Say it the way you would say it to a colleague. {first} reads it within one
          business day, and a person replies from a real inbox.
        </p>
      </header>

      <div id="start" className="bpk-main">
        <div id="intake" className="bpk-sheet">
          <div className="bpk-to">
            <Portrait person={reader} sizes="48px" className="bpk-to-face" />
            <p className="bpk-to-who">
              <span className="bpk-to-name">To {reader.name}</span>
              <span className="bpk-to-role">{reader.role}</span>
            </p>
            <p className="bpk-to-note">
              <span className="bpk-dot" aria-hidden="true" />
              {referral ? "Enquiry from " + referral.referral : "Written reply in one business day"}
            </p>
          </div>

          {done ? (
            <div className="bpk-done" role="status">
              <p className="bp-chip bp-chip-mint bpk-done-chip">Received</p>
              <h2 ref={doneRef} tabIndex={-1} className="bpk-done-title">
                On {first}&rsquo;s desk{name.trim() ? `, ${name.trim().split(" ")[0]}` : ""}.
              </h2>
              <p className="bpk-done-body">
                Your note is stored with us under reference{" "}
                <span className="bpk-ref">{shortId(done.id)}</span>
                {done.emailed ? ", and a copy went to the studio inbox" : ""}. A person
                replies to {email.trim()} from a real inbox, within one business day.
              </p>

              <ol className="bpk-next" aria-label="What happens next">
                <li>
                  <span className="bpk-next-when">Within one business day</span>
                  <span>{reader.name} reads it and a named engineer replies.</span>
                </li>
                <li>
                  <span className="bpk-next-when">In that reply</span>
                  <span>The first read is free and does not ask for a meeting.</span>
                </li>
                <li>
                  <span className="bpk-next-when">Before anything is agreed</span>
                  <span>Every price is published before you commit to anything.</span>
                </li>
              </ol>

              <div className="bpk-done-acts">
                <Link href="/work" className="bp-btn bp-btn-ink">
                  See the work
                  <span className="bp-btn-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
                <p className="bpk-done-more">
                  Want to add detail in the meantime?{" "}
                  <Link href={`/start${query}`}>Answer six short questions</Link> and we will have a
                  brief ready when we write back.
                </p>
              </div>
            </div>
          ) : (
            <form id={ids.form} className="bpk-form" onSubmit={submit} noValidate>
              <div className="bpk-write">
                <label htmlFor={ids.build} className="bpk-write-label">
                  What are you building, or what needs solving?
                </label>
                <textarea
                  ref={buildRef}
                  id={ids.build}
                  className="bpk-text"
                  rows={4}
                  value={build}
                  onChange={(event) => {
                    setBuild(event.target.value);
                    clear("build");
                  }}
                  onKeyDown={onBuildKey}
                  placeholder="A product idea, an existing app, a problem nobody has cracked…"
                  aria-describedby={problem?.field === "build" ? ids.error : ids.hint}
                  aria-invalid={problem?.field === "build" || undefined}
                  required
                />
                <p id={ids.hint} className="bpk-write-hint">
                  <span>A couple of lines is enough.</span>
                  <span aria-hidden="true">
                    {words > 0 ? `${words} ${words === 1 ? "word" : "words"}` : ""}
                  </span>
                </p>
                {errorFor("build")}
              </div>

              <fieldset className="bpk-opt-set">
                <legend className="bpk-legend">
                  Optional <span>Pick what is true, skip the rest.</span>
                </legend>
                <Choice lead="Right now it is" options={stages} value={stage} onPick={setStage} />
                <Choice lead="On timing," options={timings} value={timing} onPick={setTiming} />
                <Choice
                  lead="The budget is"
                  options={budgets}
                  value={budget}
                  onPick={setBudget}
                  sentence={false}
                />
              </fieldset>

              <div className="bpk-sign">
                <p className="bpk-sign-line">
                  <label htmlFor={ids.name}>I am</label>
                  <input
                    ref={nameRef}
                    id={ids.name}
                    type="text"
                    className="bpk-input bpk-input-name"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      clear("name");
                    }}
                    placeholder="a first name is plenty"
                    aria-describedby={problem?.field === "name" ? ids.error : undefined}
                    aria-invalid={problem?.field === "name" || undefined}
                    required
                  />
                  <label htmlFor={ids.email}>and you can reply to me at</label>
                  <input
                    ref={emailRef}
                    id={ids.email}
                    type="email"
                    inputMode="email"
                    className="bpk-input bpk-input-email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      clear("email");
                    }}
                    placeholder="you@company.com"
                    aria-describedby={problem?.field === "email" ? ids.error : undefined}
                    aria-invalid={problem?.field === "email" || undefined}
                    required
                  />
                </p>
                {errorFor("name")}
                {errorFor("email")}
              </div>

              {/* Left empty by people. Filled by scripts. */}
              <div className="bpk-trap" aria-hidden="true">
                <label htmlFor={ids.trap}>Company site</label>
                <input
                  id={ids.trap}
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(event) => setHoneypot(event.target.value)}
                />
              </div>

              <div className="bpk-close">
                <label htmlFor={ids.consent} className="bpk-consent">
                  <input
                    ref={consentRef}
                    id={ids.consent}
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => {
                      setConsent(event.target.checked);
                      clear("consent");
                    }}
                    aria-describedby={problem?.field === "consent" ? ids.error : undefined}
                    aria-invalid={problem?.field === "consent" || undefined}
                  />
                  <span className="bpk-check" aria-hidden="true">
                    <svg viewBox="0 0 16 16" width="16" height="16">
                      <path d="M3.5 8.4l3 3 6-6.6" />
                    </svg>
                  </span>
                  <span>
                    You may store this message and reply to me by email.{" "}
                    <Link href="/legal/privacy-policy">Privacy</Link>
                  </span>
                </label>
                {errorFor("consent")}
                {errorFor("server")}

                <div ref={sendRef} className="bpk-send">
                  <button type="submit" className="bp-btn bp-btn-pulse" disabled={busy}>
                    {busy ? "Sending…" : `Send to ${first}`}
                    <span className="bp-btn-arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                  <p className="bpk-send-note">Nothing is sent until you press the button.</p>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      <aside className="bpk-side" aria-label="Your note and the studio">
        <section
          className={done ? "bpk-slip is-done" : "bpk-slip"}
          aria-labelledby={`${ids.form}-slip`}
        >
          <div className="bpk-slip-top">
            <h2 id={`${ids.form}-slip`} className="bpk-slip-title">
              {done ? "What we received" : "What we will receive"}
            </h2>
            <p className="bpk-slip-state" data-state={done ? "done" : busy ? "busy" : "idle"}>
              <span aria-hidden="true" />
              {status}
            </p>
          </div>

          <div className="bpk-slip-body">
            {build.trim() ? (
              <p className="bpk-slip-words">{build.trim()}</p>
            ) : (
              <p className="bpk-slip-words is-empty">Your words appear here as you write them.</p>
            )}
          </div>

          <dl className="bpk-slip-rows">
            {slipRows.map((row) => (
              <div key={row.label} className={row.value ? "is-set" : undefined}>
                <dt>{row.label}</dt>
                <dd key={row.value ?? "empty"}>{row.value ?? row.empty}</dd>
              </div>
            ))}
          </dl>

          <p className="bpk-slip-foot">
            {done
              ? `Reference ${shortId(done.id)}`
              : "A preview of your own words, exactly as written. Nothing is generated."}
          </p>
        </section>

        <div className="bpk-direct">
          <div className="bpk-direct-row">
            <h2 className="bpk-sub">Or write directly</h2>
            <a className="bpk-mail" href={`mailto:${studioEmail}`}>
              {studioEmail}
            </a>
          </div>

          <div className="bpk-direct-row">
            <h2 className="bpk-sub">The studio</h2>
            <p className="bpk-fact">
              {legalName}
              <span>{address}</span>
            </p>
            <TwoClocks offset={offset} note={offsetNote} />
          </div>

          <ul className="bpk-ways">
            <li>
              <Link href={`/start${query}`}>
                <span className="bpk-ways-t">Prefer a guided start?</span>
                <span className="bpk-ways-d">Six questions, and a written brief</span>
              </Link>
            </li>
            <li>
              <Link href={`/read${query}`}>
                <span className="bpk-ways-t">A stuck build?</span>
                <span className="bpk-ways-d">The Read is faster</span>
              </Link>
            </li>
          </ul>
        </div>
      </aside>

      {!done ? (
        <div className={sendInView ? "bpk-bar" : "bpk-bar is-on"} aria-hidden={sendInView}>
          <p>{words > 0 ? `${words} ${words === 1 ? "word" : "words"} so far` : `To ${reader.name}`}</p>
          <button
            type="submit"
            form={ids.form}
            className="bp-btn bp-btn-pulse"
            disabled={busy}
            tabIndex={sendInView ? -1 : 0}
          >
            {busy ? "Sending…" : "Send"}
            <span className="bp-btn-arrow" aria-hidden="true">
              →
            </span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
