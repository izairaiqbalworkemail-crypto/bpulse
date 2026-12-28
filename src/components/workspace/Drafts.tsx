"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

type Entry = { text: string; id: string; replyTo?: string | null };
const Drafts = createContext<Map<string, Entry> | null>(null);

// The layout keeps edits in memory between routes. Client messages also use a private server draft.
export function DraftProvider({ children }: { children: ReactNode }) {
  const [cache] = useState(() => new Map<string, Entry>());
  return <Drafts.Provider value={cache}>{children}</Drafts.Provider>;
}
export function useDraft(key: string, makeId: () => string, initial?: Entry) {
  const drafts = useContext(Drafts);
  const [draft, set] = useState(
    () => drafts?.get(key) ?? initial ?? { text: "", id: makeId() }
  );
  function update(
    value: string | ((previous: string) => string),
    fresh = false
  ) {
    const text = typeof value === "function" ? value(draft.text) : value;
    const next = { ...draft, text, id: fresh ? makeId() : draft.id };
    if (text || draft.replyTo) drafts?.set(key, next);
    else drafts?.delete(key);
    set(next);
  }
  function clear() {
    drafts?.delete(key);
    set({ text: "", id: makeId() });
  }
  function reply(replyTo: string | null) {
    const next = { ...draft, replyTo };
    drafts?.set(key, next);
    set(next);
  }
  return [
    draft.text,
    update,
    draft.id,
    clear,
    draft.replyTo ?? null,
    reply,
  ] as const;
}
