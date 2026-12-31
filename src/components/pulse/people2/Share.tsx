"use client";

import { useEffect, useState } from "react";
import s from "./profile.module.css";

/** Copy the profile address, or open LinkedIn's own share page. No third-party script. */
export function Share({ url, name }: { url: string; name: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 2400);
    return () => window.clearTimeout(timer);
  }, [state]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
  }
  return (
    <>
      <button type="button" className={s.reach} onClick={copy}>
        <span aria-live="polite">
          {state === "copied"
            ? "Link copied"
            : state === "failed"
              ? "Copy from the address bar"
              : "Copy profile link"}
        </span>
      </button>
      <a
        className={s.reach}
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share on LinkedIn, ${name}’s profile (opens in a new tab)`}
      >
        Share on LinkedIn
      </a>
    </>
  );
}
