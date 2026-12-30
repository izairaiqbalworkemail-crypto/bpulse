"use client";
import { useEffect, useState, type ReactNode } from "react";
import s from "./talent.module.css";
export function Action({
  id,
  action,
  label,
  endpoint = "application",
  children,
  quiet = false,
  confirm = false,
  stay = false,
}: {
  id?: string;
  action: string;
  label: string;
  children?: ReactNode;
  endpoint?: string;
  quiet?: boolean;
  confirm?: boolean;
  stay?: boolean;
}) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [done, setDone] = useState(false);
  return (
    <form
      className={s.form}
      method="post"
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        const fields = Object.fromEntries(new FormData(e.currentTarget));
        setPending(true);
        setError("");
        setDone(false);
        try {
          const res = await fetch(
            endpoint.startsWith("/") ? endpoint : "/api/careers/" + endpoint,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...fields, id, action }),
              signal: AbortSignal.timeout(20000),
            }
          );
          const data = await res.json();
          if (!res.ok || !data.ok) {
            setError(
              res.status === 429
                ? "Please wait a minute and try again."
                : data.error || "Please try again."
            );
            setPending(false);
            return;
          }
          if (stay) {
            setPending(false);
            setDone(true);
            return;
          }
          window.location.replace(
            endpoint === "access"
              ? "/careers/application"
              : location.pathname + location.search
          );
        } catch {
          setPending(false);
          setError(
            "We couldn’t confirm the change. Refresh before trying again."
          );
        }
      }}
    >
      <fieldset disabled={pending}>
        {children}
        {confirm && (
          <label>
            <input type="checkbox" name="confirm" value="yes" required /> I
            confirm this action
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        {done && (
          <p role="status">
            If we have a matching application, we’ll send a one-time link. Check
            your spam folder or contact hr@bpulse.dev if you need help.
          </p>
        )}
        <button className={quiet ? s.text : s.primary} type="submit">
          {pending ? "Please wait…" : label}
        </button>
      </fieldset>
    </form>
  );
}
export function Access({ signedIn = false }: { signedIn?: boolean }) {
  const [code, setCode] = useState("");
  useEffect(() => {
    const value = new URLSearchParams(location.hash.slice(1)).get("verify");
    if (value) {
      window.history.replaceState(window.history.state, "", location.pathname);
      queueMicrotask(() => setCode(value));
    }
  }, []);
  return (
    <>
      {code && (
        <Action action="verify" endpoint="access" label="Open my application">
          <input type="hidden" name="code" value={code} />
        </Action>
      )}
      {!signedIn && (
        <Action
          action="recover"
          endpoint="access"
          label="Send a private link"
          stay
        >
          <label>
            Application email
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </label>
          <label>
            Application reference <span>Optional</span>
            <input name="reference" maxLength={128} />
          </label>
        </Action>
      )}
    </>
  );
}
