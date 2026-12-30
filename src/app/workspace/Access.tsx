"use client";

import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/workspace/Icon";
import styles from "./access.module.css";

/**
 * The studio route: brief, then work, then handover. Drawn on the dark panel
 * as the studio's own motion graphic — a track that draws in, a signal that
 * keeps flowing along it, and a coral arrival dot. Nothing here is a picture
 * of the interface.
 */
const ROUTE = "M16 208 C112 208 118 64 214 64 S312 208 384 208";

function Route() {
  return (
    <svg
      className={styles.route}
      viewBox="0 0 400 272"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path className={styles.track} d={ROUTE} />
      <path className={styles.progress} d={ROUTE} />
      <circle className={styles.station} cx="16" cy="208" r="6" />
      <circle className={styles.station} cx="214" cy="64" r="6" style={{ animationDelay: "0.4s" }} />
      <circle className={styles.halo} cx="384" cy="208" r="17" />
      <circle className={styles.arrive} cx="384" cy="208" r="8" />
    </svg>
  );
}

export default function Access({ verify = false }: { verify?: boolean }) {
  const [state, setState] = useState<
    "ready" | "working" | "sent" | "invalid" | "error"
  >("ready");
  const token = useRef("");
  useEffect(() => {
    if (verify && location.hash) {
      token.current = location.hash.slice(1);
      history.replaceState(history.state, "", location.pathname);
    }
  }, [verify]);

  return (
    <section className={styles.access}>
      <div className={styles.art}>
        <div className={styles.brand}>
          <Logo />
          bpulse
        </div>
        <p className={styles.tag}>
          From the first brief
          <br />
          to the final handover.
        </p>
        <Route />
      </div>

      <div className={styles.entry}>
        <p className={styles.eyebrow}>Client workspace</p>
        <h1>{verify ? "Confirm your email" : "Open your workspace"}</h1>

        {state === "sent" ? (
          <div>
            <p role="status" className={styles.status}>
              Check your inbox and spam folder. Open the email within 15 minutes
              to sign in.
            </p>
            <button
              className={styles.primary}
              onClick={() => setState("ready")}
            >
              Request another link
              <Icon name="arrow" />
            </button>
          </div>
        ) : state === "invalid" ? (
          <p role="alert" className={styles.alert}>
            This link has expired or was already used.{" "}
            <a href="/workspace">Request a new link</a>.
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
                      verify
                        ? { token: token.current }
                        : Object.fromEntries(values)
                    ),
                  }
                );
                if (response.ok && verify) {
                  location.replace("/workspace");
                  return;
                }
                if (response.ok) setState("sent");
                else
                  setState(
                    verify && response.status === 400 ? "invalid" : "error"
                  );
              } catch {
                setState("error");
              }
            }}
          >
            <p>
              {verify
                ? "Continue to see your requests. Only open this link if you asked for it."
                : "Enter the email you shared with the studio. We’ll send a one-time link that expires in 15 minutes."}
            </p>
            {!verify && (
              <div className={styles.field}>
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  className={styles.input}
                  placeholder="you@company.com"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
                <input
                  name="website"
                  type="text"
                  hidden
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>
            )}
            <button className={styles.primary} disabled={state === "working"}>
              {state === "working"
                ? "Please wait…"
                : verify
                  ? "Verify and open workspace"
                  : "Email me a link"}
              <Icon name="arrow" />
            </button>
            {state === "error" && (
              <p role="alert" className={styles.alert}>
                We couldn’t complete that request. Check your details and try
                again shortly.
              </p>
            )}
          </form>
        )}

        <p className={styles.foot}>
          Need help? <a href="mailto:contact@bpulse.dev">Contact the studio</a>
        </p>
      </div>
    </section>
  );
}
