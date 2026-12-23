"use client";

import { useSyncExternalStore } from "react";
import { needs } from "@/content/capabilities";
import { resolveOrigin, type EnquiryOrigin } from "@/lib/intake/origin";
import { homePath, nextStepFor } from "./homePaths";

function subscribe(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener("studio-path", notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener("studio-path", notify);
  };
}

export function discoveryFrom(search: string) {
  const params = new URLSearchParams(search);
  const single = (key: string) =>
    params.getAll(key).length === 1 ? params.get(key) : undefined;
  const origin = resolveOrigin({
    person: single("person"),
    project: single("project"),
    capability: single("capability"),
    mission: single("mission"),
  })?.origin;
  const requested = needs.find(n=>n.id===single("need"))
    ??needs.find(n=>n.id===single("goal"))
    ??needs.find(n=>n.capability===origin?.capability || n.href==="/missions/"+origin?.mission);
  const plan=nextStepFor(requested?.id??"new-product");
  const goal=homePath(plan.need.id==="systems"||plan.need.id==="run"?"existing":plan.need.id);
  return {
    goal,
    plan,
    origin: {
      ...origin,
      capability: origin?.capability ?? plan.need.capability,
    },
  };
}

export type Reference = Pick<EnquiryOrigin, "person" | "project">;
export type StartEnquiry = (ref?: Reference) => void;

function update(values: Record<string, string | undefined>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event("studio-path"));
}

export function chooseNeed(id: string) {
  const extra = id === "systems" || id === "run";
  update({
    goal: extra ? "existing" : id,
    need: extra ? id : undefined,
    capability: undefined,
    mission: undefined,
  });
}

export function setReference(ref: Reference) {
  update(ref);
}

export function useHomePath() {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => ""
  );
  return discoveryFrom(search);
}
