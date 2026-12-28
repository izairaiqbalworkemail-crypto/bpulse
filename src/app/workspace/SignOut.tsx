"use client";

import styles from "./workspace.module.css";

/**
 * A same-origin form POST carries no Origin header, so the server's
 * same-origin check rejects it. Sign out through fetch instead.
 */
export function SignOut({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className ?? styles.signOut}
      onClick={async () => {
        await fetch("/api/workspace/logout", { method: "POST", redirect: "manual" });
        location.replace("/workspace");
      }}
    >
      Sign out
    </button>
  );
}
