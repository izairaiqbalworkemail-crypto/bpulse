"use client";

import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import styles from "./access.module.css";
import { Icon } from "@/components/workspace/Icon";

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
        <div className={styles.accessBrand}>
          <Logo />
          bpulse
        </div>
        <p>
          From the first brief
          <br />
          to the final handover.
        </p>
        <svg
          aria-hidden="true"
          className={styles.contours}
          viewBox="0 0 440 320"
          fill="none"
        >
          {Array.from({ length: 32 }, (_, i) => (
            <path
              key={i}
              stroke={i === 9 ? "#faca83" : "#7df4d6"}
              strokeOpacity={i === 9 ? 1 : 0.35 + i / 66}
              strokeWidth={i === 9 ? 2.6 : 1}
              d={`M -10 ${90 + i * 6} C 100 ${-130 + i * 16}, 210 ${430 - i * 14}, 450 ${58 + i * 9}`}
            />
          ))}
        </svg>
      </div>
      <div className={styles.entry}>
        <h1>{verify ? "Confirm your email" : "Open your workspace"}</h1>
        {state === "sent" ? (
          <div>
            <p role="status">
              Check your inbox and spam folder. Open the email within 15 minutes
              to sign in.
            </p>
            <button
              className={styles.primary}
              onClick={() => setState("ready")}
            >
              Request another link
            </button>
          </div>
        ) : state === "invalid" ? (
          <p role="alert">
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
              <>
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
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
              </>
            )}
            <button className={styles.primary} disabled={state === "working"}>
              {state === "working"
                ? "Please wait…"
                : verify
                  ? "Verify and open workspace"
                  : "Email me a link"}{" "}
              <Icon name="arrow" />
            </button>
            {state === "error" && (
              <p role="alert">
                We couldn’t complete that request. Check your details and try
                again shortly.
              </p>
            )}
          </form>
        )}
        <p className={styles.accessFoot}>
          Need help? <a href="mailto:contact@bpulse.dev">Contact the studio</a>
        </p>
      </div>
    </section>
  );
}
