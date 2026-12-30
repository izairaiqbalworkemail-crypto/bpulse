"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { runMatchAction } from "@/app/match/actions";
import {
  emptyMatchState,
  type MatchActionState,
} from "@/lib/match/action-state";
import { cleanupTerms } from "@/content/cleanup-tools";
import { type SignalId } from "@/content/signals";
import { MatchResult } from "@/components/match/MatchResult";
import { emptyDesk, loadDesk, saveDesk } from "@/lib/conversation/persist";
import type { MatchOutcome } from "@/lib/match/types";
import { track } from "@/lib/analytics/public";
import s from "@/components/tools/studio.module.css";

const EXAMPLE =
  "We built a payroll tool over eight months. It works on staging. We've never deployed to production and nobody left knows how the auth was wired.";

const MATCH_ID = "match";

function logOutcome(
  eventId: string | null,
  outcome: "viewed" | "booked" | "chose_other" | "became_check" | "abandoned",
) {
  if (!eventId) return;
  void fetch("/api/match/outcome", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ matchEventId: eventId, outcome }),
  });
}

export function MatchDesk({
  compact = false,
}: Readonly<{ compact?: boolean }>) {
  const resultRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(
    runMatchAction,
    emptyMatchState,
  );
  const [draft, setDraft] = useState("");
  const restored = useRef(false);
  const [view, setView] = useState<"form" | "result">("form");
  const [removed, setRemoved] = useState<SignalId[]>([]);
  const [rerun, setRerun] = useState<MatchActionState | null>(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const completedFor = useRef<string | null>(null);
  const [session] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `session-${Date.now()}`,
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    track("match.started", { surface: compact ? "match-compact" : "match" });
  }, [compact]);

  // The saved draft is restored after the first paint, so the server and the
  // client render the same empty field and hydration stays clean.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const saved = loadDesk(MATCH_ID).answers.description ?? "";
    if (!saved) return;
    const frame = requestAnimationFrame(() => setDraft(saved));
    return () => cancelAnimationFrame(frame);
  }, []);

  function remember(value: string) {
    setDraft(value);
    saveDesk(MATCH_ID, {
      answers: { description: value },
      seen: emptyDesk().seen,
    });
  }

  const current = rerun ?? state;
  const showResults = current.outcome != null && view === "result" && !pending;

  useEffect(() => {
    if (showResults) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (current.eventId && completedFor.current !== current.eventId) {
        completedFor.current = current.eventId;
        track("match.completed", { surface: compact ? "match-compact" : "match" });
      }
    }
  }, [compact, current.eventId, showResults]);

  async function toggleSignal(id: SignalId, remove: boolean) {
    if (busy || !current.description) return;
    const next = remove
      ? removed.includes(id)
        ? removed
        : [...removed, id]
      : removed.filter((item) => item !== id);
    setRemoved(next);
    setBusy(true);
    try {
      const response = await fetch("/api/match/signals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          description: current.description,
          remove: next,
          session,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        outcome?: MatchOutcome;
        eventId?: string;
        token?: string;
        error?: string;
      };
      if (!response.ok || !data.ok || !data.outcome) {
        throw new Error(data.error ?? "The match did not re-run.");
      }
      setRerun({
        outcome: data.outcome,
        eventId: data.eventId ?? null,
        token: data.token ?? null,
        description: current.description,
        error: null,
      });
    } catch {
      setRemoved(remove ? removed.filter((item) => item !== id) : removed);
    } finally {
      setBusy(false);
    }
  }

  function again() {
    logOutcome(current.eventId, "abandoned");
    remember(current.description || draft);
    setView("form");
    setRemoved([]);
    setRerun(null);
  }

  return (
    <div className={compact ? "" : s.matchDesk}>
      {showResults && current.outcome ? (
        <div ref={resultRef} className={s.resultWrap}>
          {cleanupTerms.test(current.description || draft) && (
            <Link className={s.softLink} href="/vibe-code-cleanup#launch-check">
              Launch Check for AI apps →
            </Link>
          )}
          <MatchResult
            key={current.eventId ?? "run"}
            outcome={current.outcome}
            eventId={current.eventId}
            token={current.token}
            description={current.description || draft}
            removed={removed}
            onToggleSignal={toggleSignal}
          />
          <button type="button" onClick={again} className={s.again}>
            Describe it again
          </button>
        </div>
      ) : (
        <form
          ref={formRef}
          action={action}
          onSubmit={() => {
            setView("result");
            setRemoved([]);
            setRerun(null);
            saveDesk(MATCH_ID, {
              answers: { description: draft },
              seen: [],
            });
          }}
          className={s.sheet}
        >
          <div className={s.sheetHead}>
            <span className={s.sheetTitle}>The match</span>
            <span className={s.sheetNote}>Nothing about you is stored</span>
          </div>
          <div className={s.composer}>
            <label htmlFor="match-description" className={s.composerLabel}>
              What will not ship?
            </label>
            <textarea
              id="match-description"
              name="description"
              value={draft}
              onChange={(event) => remember(event.target.value)}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                  event.preventDefault();
                  formRef.current?.requestSubmit();
                }
              }}
              placeholder={EXAMPLE}
              rows={5}
              maxLength={10_000}
              className={s.composerInput}
            />
            <div className={s.composerFoot}>
              <button
                type="button"
                className={s.example}
                onClick={() => remember(EXAMPLE)}
              >
                Use an example
              </button>
              <span className={s.composerHint}>
                {draft.trim().length
                  ? `${draft.trim().length} characters · ⌘↵ to read`
                  : "A few lines are enough"}
              </span>
            </div>
            {current.error ? (
              <p className={s.composerError} role="alert">
                {current.error}
              </p>
            ) : null}
            <div className={s.composerBar}>
              <span className={s.composerHint}>
                Read against published conditions, in the browser
              </span>
              <button
                type="submit"
                disabled={pending || !draft.trim()}
                className={s.primary}
              >
                {pending ? "Reading…" : "Read it"} <span aria-hidden="true">→</span>
              </button>
            </div>
            <input type="hidden" name="session" value={session} />
          </div>
        </form>
      )}
    </div>
  );
}
