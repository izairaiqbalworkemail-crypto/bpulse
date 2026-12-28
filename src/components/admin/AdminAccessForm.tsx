"use client";

import { type FormEvent, useState, useEffect, useRef } from "react";
import s from "@/app/admin/login/access.module.css";

async function post(
  action: "request" | "verify",
  body: Record<string, string>
) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch("/api/studio/auth/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) return { status: response.status };
    const data = await response.json();
    return {
      status: response.status,
      redirectTo: data.redirectTo as string | undefined,
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export function AdminAccessForm({ verify = false }: { verify?: boolean }) {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"request" | "confirm" | "sent" | "opening">(
    verify ? "confirm" : "request"
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [slow, setSlow] = useState(false);
  const token = useRef("");
  const locked = useRef(false);
  useEffect(() => {
    if (location.hash) {
      token.current = location.hash.slice(1);
      history.replaceState(history.state, "", location.pathname);
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  useEffect(() => {
    if (step !== "opening") return;
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, [step]);

  function reset() {
    token.current = "";
    setError("");
    setStep("request");
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (locked.current) return;
    const verifyLink = step === "confirm";
    if (verifyLink && !token.current) {
      reset();
      setError(
        "This link is incomplete. Open the original email or request a new link."
      );
      return;
    }
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const result = verifyLink
        ? await post("verify", { token: token.current })
        : await post("request", { email: email.trim(), redirectTo: "/admin" });
      if (result.status === 429) {
        setError("Too many attempts. Wait a minute before trying again.");
      } else if (verifyLink && result.status === 404) {
        reset();
        setError(
          "This link expired or was already used. Request a fresh link below."
        );
      } else if (verifyLink && result.status === 200 && result.redirectTo) {
        const dest = new URL(result.redirectTo, location.origin);
        if (
          dest.origin !== location.origin ||
          !/^\/(admin|studio)(\/|$)/.test(dest.pathname)
        )
          throw new Error();
        token.current = "";
        setStep("opening");
        location.replace(dest.href);
      } else if (!verifyLink && result.status === 202) {
        setStep("sent");
      } else throw new Error();
    } catch {
      setError(
        verifyLink
          ? "We couldn’t confirm your session. Check your connection and try again."
          : "We couldn’t confirm the request. Check your inbox before trying again."
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  if (step === "opening")
    return (
      <div role="status">
        <h1>Opening your studio</h1>
        <p>Signed in. Loading your overview…</p>
        <div className={s.progress} />
        {slow && <a href="/admin">Open overview again →</a>}
      </div>
    );
  if (step === "sent")
    return (
      <div role="status">
        <h1>Check your inbox</h1>
        <p>
          If <b>{email}</b> has access, look for <b>bpulse studio sign in</b>.
          The link works once and expires in 10 minutes.
        </p>
        <p>Check Spam, or verify the address below.</p>
        <button className={s.secondary} onClick={reset}>
          Change email or request another link
        </button>
      </div>
    );
  const confirm = step === "confirm";
  return (
    <>
      <h1>{confirm ? "Open the studio" : "Sign in to the studio"}</h1>
      <p>
        {confirm
          ? "Continue only if you requested this link. It works once and expires after 10 minutes."
          : "Enter your work email for a one-time sign-in link. You’ll have 10 minutes to use it."}
      </p>
      <form onSubmit={submit} aria-busy={busy}>
        {!confirm && (
          <>
            <label htmlFor="email">Work email</label>
            <input
              id="email"
              type="email"
              value={email}
              required
              autoComplete="email"
              disabled={busy}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </>
        )}
        <button type="submit" disabled={busy}>
          {busy ? (
            <span role="status">
              {confirm ? "Verifying your link…" : "Requesting link…"}
            </span>
          ) : (
            <>
              {confirm ? "Verify and open studio" : "Send sign in link"}
              <span aria-hidden="true"> →</span>
            </>
          )}
        </button>
      </form>
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
      {confirm && !busy && (
        <button className={s.secondary} onClick={reset}>
          Request a new link
        </button>
      )}
    </>
  );
}
