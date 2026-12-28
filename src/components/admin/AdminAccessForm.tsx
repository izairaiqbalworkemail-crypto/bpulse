"use client";

import { type FormEvent, useState, useEffect, useRef } from "react";

export function AdminAccessForm({ verify = false }: { verify?: boolean }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const token = useRef("");
  const [confirm, setConfirm] = useState(verify);
  useEffect(() => {
    if (!location.hash) return;
    token.current = location.hash.slice(1);
    history.replaceState(null, "", location.pathname);
  }, []);

  async function openStudio() {
    setBusy(true);
    try {
      const response = await fetch("/api/studio/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.current }),
      });
      if (!response.ok) throw new Error();
      const { redirectTo } = await response.json();
      location.replace(redirectTo);
    } catch {
      setMessage(
        "This link is unavailable, expired or already used. Request a new link."
      );
      setConfirm(false);
      setBusy(false);
    }
  }

  async function requestLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/studio/auth/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, redirectTo: "/admin" }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };
      if (!response.ok || data.ok === false) {
        setMessage(data.error ?? "Could not request sign in link.");
      } else {
        setMessage(
          "If this address has access, check your inbox for a link valid for 10 minutes."
        );
      }
    } catch {
      setMessage("Could not request sign in link.");
    } finally {
      setBusy(false);
    }
  }

  if (confirm)
    return (
      <>
        <h1 className="font-newsreader text-[38px] text-ink">
          Open the studio
        </h1>
        <p className="my-5">
          Continue only if you requested this sign-in link.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={openStudio}
          className="rounded-full bg-ink px-6 py-3 text-paper"
        >
          {busy ? "Checking…" : "Verify and open studio"}
        </button>
      </>
    );

  return (
    <>
      <h1 className="mt-3 font-newsreader text-[38px] leading-[1.08] text-ink">
        Sign in to the studio
      </h1>
      <p className="mt-4 max-w-[52ch] font-plex-sans text-[16px] leading-[1.6] text-quill">
        Use your studio email to request a one-time sign-in link. It expires in
        10 minutes.
      </p>

      <form className="mt-8 max-w-[28rem]" onSubmit={requestLink}>
        <label
          className="font-plex-mono text-[11px] uppercase tracking-[0.08em] text-quill/70"
          htmlFor="email"
        >
          Work email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-2 w-full rounded-[10px] border border-ink/20 bg-paper px-3 py-2 font-plex-sans text-[15px] text-ink"
        />
        <button
          type="submit"
          disabled={busy}
          className="mt-4 rounded-full bg-ink px-5 py-2 font-plex-sans text-[14px] text-paper disabled:opacity-70"
        >
          {busy ? "Sending" : "Send sign in link"}
        </button>
      </form>

      {message ? (
        <p role="status" className="mt-4 font-plex-sans text-[14px] text-quill">
          {message}
        </p>
      ) : null}
    </>
  );
}
