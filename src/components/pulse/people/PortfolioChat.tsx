"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useEffect } from "react";
import type { Guide } from "./guide";
import { greeting, reply, type Reply } from "./replies";

export function PortfolioChat({ guide: g }: { guide: Guide }) {
  const [turns, setTurns] = useState<{ question: string; answer: Reply }[]>([]);
  const [draft, setDraft] = useState("");
  const [warning, setWarning] = useState("");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const last = turns.at(-1);
  const current = last?.answer ?? greeting(g);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns]);
  function ask(text: string) {
    const question = text.trim();
    if (!question) return;
    const answer = reply(g, question, last?.answer);
    setTurns((history) => [...history, { question, answer }].slice(-40));
    setWarning("");
    if (text === draft) setDraft("");
    input.current?.focus({ preventScroll: true });
  }
  function prepare() {
    if (!last) return;
    try {
      const key = crypto.randomUUID();
      sessionStorage.setItem(
        "pulse-note-" + g.id + "-" + key,
        current.note ?? last.question
      );
      router.push("/contact?person=" + g.id + "&draft=" + key);
    } catch {
      setWarning(
        "Your browser blocked the draft. Copy your question into the contact form instead."
      );
    }
  }
  function message(answer: Reply) {
    return (
      <div className="pf-response">
        <p>{answer.body}</p>
        {!!answer.links?.length && (
          <div>
            {answer.links.map(({ label, url }) =>
              url.startsWith("https://") ? (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {label} ↗
                </a>
              ) : (
                <Link key={url} href={url}>
                  {label} ↗
                </Link>
              )
            )}
          </div>
        )}
      </div>
    );
  }
  return (
    <section id="ask" aria-labelledby="pf-chat-title" className="pf-chat">
      <div className="pf-chat-top">
        <span aria-hidden>
          <svg viewBox="0 0 24 24" width="24">
            <path
              d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"
              fill="currentColor"
            />
          </svg>
        </span>
        <h2 id="pf-chat-title">{g.first}’s portfolio assistant</h2>
        {last && (
          <button
            type="button"
            onClick={() => {
              setTurns([]);
              setDraft("");
              setWarning("");
              input.current?.focus();
            }}
          >
            Reset
          </button>
        )}
      </div>
      <div
        className="pf-chat-log"
        ref={log}
        role="log"
        aria-live="polite"
        aria-label="Conversation"
        tabIndex={0}
      >
        {message(greeting(g))}
        {turns.map(({ question, answer }, i) => (
          <div key={i} className="pf-turn">
            <p className="pf-question">{question}</p>
            {message(answer)}
          </div>
        ))}
      </div>
      <div className="pf-prompts">
        {current.prompts?.map((prompt) => (
          <button key={prompt} type="button" onClick={() => ask(prompt)}>
            {prompt}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
      >
        <input
          ref={input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label={`Ask about ${g.first}’s work`}
          placeholder={
            current.answers
              ? "Type your answer…"
              : `Ask about ${g.first}’s work…`
          }
          autoComplete="off"
          maxLength={800}
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Send question"
        >
          ↑
        </button>
      </form>
      <div className="pf-chat-foot">
        <span>Automated · Chat stays on this device</span>
        {last && !current.answers && (
          <button type="button" onClick={prepare}>
            {current.note
              ? "Review and edit my note →"
              : "Draft a note with my last question →"}
          </button>
        )}
      </div>
      {warning && (
        <p role="alert">
          {warning} <Link href={"/contact?person=" + g.id}>Contact us</Link>
        </p>
      )}
    </section>
  );
}
