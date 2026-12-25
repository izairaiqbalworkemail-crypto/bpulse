"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Referral } from "@/lib/intake/origin";
import type { StudioAddress } from "@/content/addresses";
import { thankYouPath } from "@/lib/intake/thank-you";
import { track } from "@/lib/analytics/public";
import { Arrow, StickyBook } from "./bits";
import s from "./contact.module.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Way = "call" | "message" | "email";
type FieldId = "build" | "name" | "email" | "consent" | "server";
type Problem = { field: FieldId; message: string };

type Props = {
  readerName: string;
  readerRole: string;
  /** The reader's portrait, rendered by the page. */
  readerFace: React.ReactNode;
  referral?: Referral;
  email: string;
  /** The reply time, as the content states it. */
  reply: string;
  inboxes: readonly StudioAddress[];
  stages: readonly string[];
  timings: readonly string[];
  budgets: readonly string[];
  initial: Way;
  bookingUrl: string | null;
};

const icons: Record<Way, React.ReactNode> = {
  call: (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="4" y="7" width="24" height="20" rx="5" />
      <path d="M4 13h24M11 4v6M21 4v6M16 17.5V20l2 1.5" />
    </svg>
  ),
  message: (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M6 6h20a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H15l-6 5v-5H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" />
      <path d="M10 12h12M10 17h7" />
    </svg>
  ),
  email: (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="4" y="7" width="24" height="18" rx="4" />
      <path d="m5 10 11 8 11-8" />
    </svg>
  ),
};

function Chips({
  lead,
  options,
  value,
  onPick,
}: {
  lead: string;
  options: readonly string[];
  value: string | null;
  onPick: (next: string | null) => void;
}) {
  const id = useId();
  return (
    <div className={s.chips}>
      <span id={id}>{lead}</span>
      <span role="group" aria-labelledby={id}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onPick(value === option ? null : option)}
          >
            {option}
          </button>
        ))}
      </span>
    </div>
  );
}

/**
 * Three ways to reach the studio, each opened in place. The form posts what
 * the contact form has always posted (type "contact", the same request id,
 * trap field, optional answers and consent) to the same endpoint, and moves
 * on only when the server returns a stored id. Asking for a call uses the
 * same form: the request is written at the top of the same message field.
 */
export function Reach({
  readerName,
  readerRole,
  readerFace,
  referral,
  email: studioEmail,
  reply,
  inboxes,
  stages,
  timings,
  budgets,
  initial,
  bookingUrl,
}: Props) {
  const [way, setWay] = useState<Way>(initial);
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
  const [done, setDone] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [requestId] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `brief-${Date.now()}`,
  );

  const started = useRef(false);
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const buildRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const ids = {
    panel: useId(),
    build: useId(),
    name: useId(),
    email: useId(),
    consent: useId(),
    trap: useId(),
    error: useId(),
    hint: useId(),
  };

  const first = readerName.split(" ")[0];
  const asksCall = way === "call";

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
          setWay("message");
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
  }, [build, way]);

  function choose(next: Way, reveal = false) {
    setWay(next);
    if (!reveal) return;
    requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }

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
          build: asksCall ? `Call requested.\n\n${build.trim()}` : build.trim(),
          ...(stage ? { state: stage } : {}),
          ...(timing ? { timeline: timing } : {}),
          ...(budget ? { budget } : {}),
          consent,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        id?: string;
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
      setDone(data.id);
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

  async function copy() {
    try {
      await navigator.clipboard.writeText(studioEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  const errorFor = (field: FieldId) =>
    problem?.field === field ? (
      <p id={ids.error} className={s.error} role="alert">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 6v5m0 3v.01M10 2l8.5 15h-17L10 2Z" />
        </svg>
        <span>
          {problem.message}
          {field === "server" ? (
            <>
              {" "}
              <a href={`mailto:${studioEmail}`}>{studioEmail}</a>
            </>
          ) : null}
        </span>
      </p>
    ) : null;

  const ready = [
    { label: "Message", ok: build.trim().length >= 10 },
    { label: "Name", ok: Boolean(name.trim()) },
    { label: "Email", ok: EMAIL_RE.test(email.trim()) },
    { label: "Consent", ok: consent },
  ];
  const status = done ? "Received" : busy ? "Sending" : "Not sent yet";

  const ways: { id: Way; title: string; line: string }[] = [
    { id: "call", title: "Book a call", line: `Ask for a time. Reply in ${reply}.` },
    { id: "message", title: "Send a message", line: `A few lines, straight to ${first}.` },
    { id: "email", title: "Email directly", line: studioEmail },
  ];

  return (
    <>
      <ul className={s.ways}>
        {ways.map((item) => {
          const inner = (
            <>
              <span className={s.wayIcon}>{icons[item.id]}</span>
              <span className={s.waySay}>
                <b>{item.title}</b>
                <span>{item.line}</span>
              </span>
              <i className={s.wayGo} aria-hidden="true">
                <Arrow />
              </i>
            </>
          );
          return (
            <li key={item.id}>
              {item.id === "call" && bookingUrl ? (
                <a className={s.way} data-way="call" href={bookingUrl} target="_blank" rel="noopener noreferrer">
                  {inner}
                </a>
              ) : (
                <button
                  type="button"
                  className={s.way}
                  data-way={item.id}
                  aria-pressed={way === item.id}
                  aria-controls={ids.panel}
                  onClick={() => choose(item.id)}
                >
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <div ref={panelRef} id="reach" className={s.stage} data-way={way} data-c4-cta="">
        <div id={ids.panel} className={s.sheet} data-c4-panel="" hidden={way === "email"}>
          <div key={asksCall ? "call" : "message"} className={s.form}>
            {done ? (
              <div className={s.done} role="status">
                <h2>On {first}&rsquo;s desk.</h2>
                <p>Your note is stored with us. Taking you to the confirmation.</p>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <div className={s.formHead}>
                  <h2>{asksCall ? "Request a call" : `Write to ${first}`}</h2>
                  {referral ? <p>Enquiry from {referral.referral}</p> : null}
                </div>

                <div className={s.field}>
                  <label htmlFor={ids.build}>
                    {asksCall
                      ? "What should the call cover, and when suits you?"
                      : "What are you building, or what needs solving?"}
                  </label>
                  <textarea
                    ref={buildRef}
                    id={ids.build}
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
                  {errorFor("build") ?? (
                    <p id={ids.hint} className={s.hint}>
                      A couple of lines is enough.
                    </p>
                  )}
                </div>

                <div className={s.pair}>
                  <div className={s.field}>
                    <label htmlFor={ids.name}>Your name</label>
                    <input
                      ref={nameRef}
                      id={ids.name}
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        clear("name");
                      }}
                      placeholder="A first name is plenty"
                      aria-describedby={problem?.field === "name" ? ids.error : undefined}
                      aria-invalid={problem?.field === "name" || undefined}
                      required
                    />
                    {errorFor("name")}
                  </div>
                  <div className={s.field}>
                    <label htmlFor={ids.email}>Your email</label>
                    <input
                      ref={emailRef}
                      id={ids.email}
                      type="email"
                      inputMode="email"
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
                    {errorFor("email")}
                  </div>
                </div>

                <details className={s.more}>
                  <summary>
                    <span>Add stage, timing and budget</span>
                    <em>Optional</em>
                  </summary>
                  <div className={s.moreIn}>
                    <Chips lead="Right now it is" options={stages} value={stage} onPick={setStage} />
                    <Chips lead="Timing" options={timings} value={timing} onPick={setTiming} />
                    <Chips lead="Budget" options={budgets} value={budget} onPick={setBudget} />
                  </div>
                </details>

                {/* Left empty by people. Filled by scripts. */}
                <div className={s.trap} aria-hidden="true">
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

                <label htmlFor={ids.consent} className={s.consent}>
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
                  <span className={s.box} aria-hidden="true">
                    <svg viewBox="0 0 16 16">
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

                <div className={s.send}>
                  <button type="submit" disabled={busy}>
                    {busy ? "Sending…" : asksCall ? "Request a call" : `Send to ${first}`}
                    <i aria-hidden="true">
                      <Arrow />
                    </i>
                  </button>
                  <p>Nothing is sent until you press the button.</p>
                </div>
              </form>
            )}
          </div>

          <aside className={s.next} aria-label="What happens next">
            <p className={s.to}>
              <span className={s.toFace}>{readerFace}</span>
              <span>
                <b>To {readerName}</b>
                <span>{readerRole}</span>
              </span>
            </p>
            <p className={s.state} data-state={done ? "done" : busy ? "busy" : "idle"} role="status">
              <i aria-hidden="true" />
              {status}
            </p>
            <ul className={s.ready} aria-label="Ready to send">
              {ready.map((item) => (
                <li key={item.label} data-ok={item.ok || undefined}>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3.5 8.4l3 3 6-6.6" />
                  </svg>
                  {item.label}
                  <span className="bp-sr">{item.ok ? ", done" : ", to do"}</span>
                </li>
              ))}
            </ul>
            <h2>What happens next</h2>
            <ol className={s.steps}>
              <li>
                <b>Within one business day</b>
                <span>{readerName} reads it and a named engineer replies.</span>
              </li>
              <li>
                <b>In that reply</b>
                <span>The first read is free and does not ask for a meeting.</span>
              </li>
              <li>
                <b>Before anything is agreed</b>
                <span>Every price is published before you commit to anything.</span>
              </li>
            </ol>
          </aside>
        </div>

        <div className={s.mail} data-c4-panel="" hidden={way !== "email"}>
          <div className={s.mailMain}>
            <h2>Write from your own inbox</h2>
            <a className={s.address} href={`mailto:${studioEmail}`}>
              {studioEmail}
            </a>
            <p>{inboxes[0]?.note}</p>
            <div className={s.mailActs}>
              <a className={s.mailGo} href={`mailto:${studioEmail}`}>
                Open my mail app
                <i aria-hidden="true">
                  <Arrow />
                </i>
              </a>
              <button type="button" onClick={copy}>
                {copied ? "Copied" : "Copy address"}
              </button>
              <span className="bp-sr" role="status">
                {copied ? "Address copied" : ""}
              </span>
            </div>
          </div>
          <ul className={s.inboxes}>
            {inboxes.slice(1).map((inbox) => (
              <li key={inbox.email}>
                <a href={`mailto:${inbox.email}`}>
                  <b>{inbox.label}</b>
                  <span>{inbox.email}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <StickyBook onPick={bookingUrl ? undefined : () => choose("call", true)} />
    </>
  );
}
