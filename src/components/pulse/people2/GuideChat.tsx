"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { Guide } from "../people/guide";
import { greeting, reply, type Reply } from "../people/replies";
import s from "./chat.module.css";

const ease = [0.2, 0.7, 0.1, 1] as const;

/**
 * The profile guide. It answers in the browser from the published profile
 * with the fixed rules in ../people/replies.ts: there is no model and nothing
 * is sent anywhere. A visitor can carry a note to Contact, where they review
 * and send it themselves. It never speaks as the person.
 *
 * One button opens it: a docked panel on a wide screen, a sheet on a phone.
 */
export function GuideChat({
  guide: g,
  offerNote,
}: {
  guide: Guide;
  /** Shown under any answer that quotes a published price, while the offer runs. */
  offerNote: string | null;
}) {
  const [turns, setTurns] = useState<{ question: string; answer: Reply }[]>([]);
  const [draft, setDraft] = useState("");
  const [warning, setWarning] = useState("");
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const router = useRouter();
  const title = useId();
  const about = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const last = turns.at(-1);
  const current = last?.answer ?? greeting(g);

  useEffect(() => {
    const node = log.current;
    if (node)
      node.scrollTo({ top: node.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [turns, reduce]);

  function show() {
    const node = dialog.current;
    if (!node || node.open) return;
    if (window.matchMedia("(max-width: 760px)").matches) node.showModal();
    else node.show();
    setOpen(true);
    input.current?.focus({ preventScroll: true });
  }
  function hide() {
    dialog.current?.close();
  }

  function ask(text: string) {
    const question = text.trim();
    if (!question) return;
    const answer = reply(g, question, last?.answer);
    setTurns((history) => [...history, { question, answer }].slice(-40));
    setWarning("");
    if (text === draft) setDraft("");
    input.current?.focus({ preventScroll: true });
  }

  /* The hand-over to Contact, exactly as the live profile does it. */
  function prepare() {
    if (!last) return;
    try {
      const key = crypto.randomUUID();
      sessionStorage.setItem(
        "pulse-note-" + g.id + "-" + key,
        current.note ?? last.question,
      );
      router.push("/contact?person=" + g.id + "&draft=" + key);
    } catch {
      setWarning(
        "Your browser blocked the draft. Copy your question into the contact form instead.",
      );
    }
  }

  function message(answer: Reply, key: string, animate: boolean) {
    return (
      <motion.div
        key={key}
        className={s.answer}
        initial={animate && !reduce ? { opacity: 0, y: 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease, delay: animate ? 0.12 : 0 }}
      >
        <p>{answer.body}</p>
        {answer.links?.length ? (
          <div className={s.links}>
            {answer.links.map(({ label, url }) =>
              url.startsWith("https://") ? (
                <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                  {label} ↗
                </a>
              ) : (
                <Link key={url} href={url}>
                  {label} →
                </Link>
              ),
            )}
          </div>
        ) : null}
        {offerNote && /\$\d/.test(answer.body) ? (
          <p className={s.offer}>
            {offerNote} <Link href="/pricing">See pricing →</Link>
          </p>
        ) : null}
      </motion.div>
    );
  }

  return (
    <>
      <button
        ref={launcher}
        type="button"
        className={s.launch}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? hide() : show())}
      >
        <Glyph />
        <span>Ask the profile guide</span>
      </button>

      <dialog
        ref={dialog}
        className={s.panel}
        aria-labelledby={title}
        aria-describedby={about}
        onClose={() => {
          setOpen(false);
          launcher.current?.focus({ preventScroll: true });
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && dialog.current?.open) {
            event.preventDefault();
            hide();
          }
        }}
        onClick={(event) => {
          // A tap on the dimmed ground behind the sheet closes it.
          if (event.target === dialog.current) hide();
        }}
      >
        <div className={s.sheet}>
          <header className={s.head}>
            <span className={s.mark} aria-hidden="true">
              <Glyph />
            </span>
            <div>
              <h2 id={title}>Profile guide</h2>
              <p id={about}>
                Automated. It answers only from {g.name}’s published profile,
                and it is not {g.first}.
              </p>
            </div>
            <button type="button" className={s.x} onClick={hide} aria-label="Close the profile guide">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </header>

          <div
            className={s.log}
            ref={log}
            role="log"
            aria-live="polite"
            aria-label="Conversation with the profile guide"
            tabIndex={0}
          >
            {message(greeting(g), "greeting", false)}
            {turns.map(({ question, answer }, index) => (
              <div key={index} className={s.turn}>
                <motion.p
                  className={s.question}
                  initial={reduce ? false : { opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3, ease }}
                >
                  <span className="bp-sr">You asked: </span>
                  {question}
                </motion.p>
                {message(answer, "a" + index, true)}
              </div>
            ))}
          </div>

          <div className={s.foot}>
            {current.prompts?.length ? (
              <div key={turns.length} className={s.prompts} role="group" aria-label="Suggested questions">
                {current.prompts.map((prompt) => (
                  <button key={prompt} type="button" onClick={() => ask(prompt)}>
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}
            <form
              className={s.form}
              onSubmit={(event) => {
                event.preventDefault();
                ask(draft);
              }}
            >
              <input
                ref={input}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                aria-label={
                  current.answers
                    ? "Type your answer"
                    : `Ask about ${g.first}’s published work`
                }
                placeholder={
                  current.answers ? "Type your answer…" : "Ask about this profile…"
                }
                autoComplete="off"
                maxLength={800}
                enterKeyHint="send"
              />
              <button type="submit" disabled={!draft.trim()} aria-label="Send">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M10 16V4M5 9l5-5 5 5" />
                </svg>
              </button>
            </form>
            {warning ? (
              <p role="alert" className={s.warning}>
                {warning} <Link href={"/contact?person=" + g.id}>Contact the studio</Link>
              </p>
            ) : null}
            <div className={s.base}>
              <span>Stays on this device.</span>
              {last ? (
                <button
                  type="button"
                  onClick={() => {
                    setTurns([]);
                    setDraft("");
                    setWarning("");
                    input.current?.focus();
                  }}
                >
                  Start over
                </button>
              ) : null}
              {last && !current.answers ? (
                <button type="button" className={s.hand} onClick={prepare}>
                  {current.note ? "Review my note in Contact →" : "Take this question to Contact →"}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

function Glyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5 5.5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-6.5L8 20v-3.5H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z" />
      <path d="M8 10h8M8 13h5" />
    </svg>
  );
}
