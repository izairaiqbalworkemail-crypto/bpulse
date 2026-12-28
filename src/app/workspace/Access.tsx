"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./workspace.module.css";

export default function Access({ verify = false }: { verify?: boolean }) {
  const [state, setState] = useState<"ready" | "working" | "sent" | "invalid" | "error">("ready");
  const token = useRef("");
  useEffect(() => {
    if (verify && location.hash) {
      token.current = location.hash.slice(1);
      history.replaceState(history.state, "", location.pathname);
    }
  }, [verify]);

  return (
    <section className={styles.access}>
      <p className={styles.eyebrow}>Email verification</p>
      <h1>{verify ? "Confirm your email" : "Open your workspace"}</h1>
      {state === "sent" ? (
        <p role="status">
          If that address has a request on file, a sign-in link will arrive shortly. Check your
          spam folder too.
        </p>
      ) : state === "invalid" ? (
        <p role="alert">
          This link has expired or was already used. <a href="/workspace">Request a new link</a>.
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (state === "working") return;
            const values = new FormData(e.currentTarget);
            setState("working");
            try {
              const response = await fetch(
                verify ? "/api/workspace/verify" : "/api/workspace/request",
                {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(
                    verify ? { token: token.current } : Object.fromEntries(values),
                  ),
                },
              );
              if (response.ok && verify) {
                location.replace("/workspace");
                return;
              }
              if (response.ok) setState("sent");
              else setState(verify && response.status === 400 ? "invalid" : "error");
            } catch {
              setState("error");
            }
          }}
        >
          <p>
            {verify
              ? "Continue to see your requests. Only open this link if you asked for it."
              : "Use the email address you gave the studio. We’ll send a single-use link that expires in 15 minutes."}
          </p>
          {!verify && (
            <>
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
              <input name="website" type="text" hidden tabIndex={-1} autoComplete="off" />
            </>
          )}
          <button className={styles.primary} disabled={state === "working"}>
            {state === "working"
              ? "Please wait…"
              : verify
                ? "Verify and open workspace"
                : "Email me a link"}
          </button>
          {state === "error" && (
            <p role="alert">
              We couldn’t complete that request. Check your details and try again shortly.
            </p>
          )}
        </form>
      )}
      <p className={styles.accessFoot}>
        <a href="mailto:contact@bpulse.dev">Contact the studio</a>
      </p>
    </section>
  );
}
