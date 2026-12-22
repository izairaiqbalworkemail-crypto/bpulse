"use client";

import { useEffect, useState } from "react";

/**
 * Sharing a profile: copy its address, or open LinkedIn's own share page
 * with the address filled in. No third-party script is loaded.
 */
export function ShareActions({ url, name }: { url: string; name: string }) {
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

  const linkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

  return (
    <div className="bpp-share">
      <button type="button" className="bpp-share-btn" onClick={copy}>
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          {state === "copied" ? (
            <path d="M4.5 10.5 8.5 14.5 15.5 6" />
          ) : (
            <>
              <path d="M8.6 11.4a3.2 3.2 0 0 0 4.5 0l2.4-2.4a3.2 3.2 0 0 0-4.5-4.5l-.9.9" />
              <path d="M11.4 8.6a3.2 3.2 0 0 0-4.5 0l-2.4 2.4a3.2 3.2 0 0 0 4.5 4.5l.9-.9" />
            </>
          )}
        </svg>
        <span aria-live="polite">
          {state === "copied"
            ? "Link copied"
            : state === "failed"
              ? "Copy failed, use the address bar"
              : "Copy link"}
        </span>
      </button>
      <a
        className="bpp-share-btn"
        href={linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share ${name}'s profile on LinkedIn (opens in a new tab)`}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d="M11 4h5v5" />
          <path d="M16 4 9 11" />
          <path d="M14 11.5V15a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3.5" />
        </svg>
        Share on LinkedIn
      </a>
    </div>
  );
}
