"use client";

import { useState, useTransition, type ReactNode } from "react";
import { saveAccount } from "./actions";
import styles from "./account.module.css";

export function SettingsForm({
  clientId,
  section,
  children,
}: {
  clientId: string;
  section: "profile" | "preferences";
  children: ReactNode;
}) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ message?: string; error?: string }>({});
  return (
    <form
      onChange={() => setResult({})}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setResult({});
        start(async () => {
          try {
            setResult(await saveAccount(clientId, section, data));
          } catch {
            setResult({ error: "Couldn’t confirm the save. Check your connection and try again." });
          }
        });
      }}
    >
      <fieldset disabled={pending} aria-label={section === "profile" ? "Profile" : "Email preferences"}>
        {children}
        <div className={styles.actions}>
          <button type="submit" className={styles.save}>
            {pending ? "Saving…" : section === "profile" ? "Save profile" : "Save preferences"}
          </button>
          {result.error && <p role="alert">{result.error}</p>}
          <p role="status">{result.message}</p>
        </div>
      </fieldset>
    </form>
  );
}
