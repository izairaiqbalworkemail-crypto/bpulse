"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

type Entry = { text: string; id: string };
const Drafts = createContext<Map<string, Entry> | null>(null);

// The authenticated layout owns drafts. Nothing private is persisted on disk.
export function DraftProvider({ children }: { children: ReactNode }) {
  const [cache] = useState(() => new Map<string, Entry>());
  return <Drafts.Provider value={cache}>{children}</Drafts.Provider>;
}
export function useDraft(key: string, makeId: () => string) {
  const drafts = useContext(Drafts);
  const [draft, set] = useState(
    () => drafts?.get(key) ?? { text: "", id: makeId() }
  );
  function update(value: string | ((previous: string) => string)) {
    const text = typeof value === "function" ? value(draft.text) : value;
    const next = { ...draft, text };
    if (text) drafts?.set(key, next);
    else drafts?.delete(key);
    set(next);
  }
  function clear() {
    drafts?.delete(key);
    set({ text: "", id: makeId() });
  }
  return [draft.text, update, draft.id, clear] as const;
}
