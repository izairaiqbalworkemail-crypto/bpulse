"use client";

/**
 * A same-origin form POST carries no Origin header, so the server's
 * same-origin check rejects it. Sign out through fetch instead.
 */
export function SignOut() {
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/workspace/logout", { method: "POST", redirect: "manual" });
        location.replace("/workspace");
      }}
    >
      Sign out
    </button>
  );
}
