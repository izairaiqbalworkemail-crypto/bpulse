"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import styles from "@/app/admin/admin.module.css";

export type FormResult = { ok: boolean; message?: string; error?: string };

/**
 * A server-action form with pending and result states.
 *
 * The fields stay in the server component that owns the page; only this shell
 * is a client component, so there is no per-field client state.
 */
export function ActionForm({
  action,
  submitLabel,
  children,
  resetOnSuccess = true,
  className,
  compact = false,
}: {
  action: (formData: FormData) => Promise<FormResult>;
  submitLabel: string;
  children: ReactNode;
  resetOnSuccess?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();

  return (
    <form
      ref={form}
      className={`${compact ? styles.pickerRow : styles.formGrid} ${className ?? ""}`}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setMessage(null);
        setError(null);
        startTransition(async () => {
          const result: FormResult = await action(data).catch(() => ({
            ok: false,
            error: "Could not confirm the save. Check the project before retrying.",
          }));
          if (result.ok) {
            setMessage(result.message ?? "Saved.");
            if (resetOnSuccess) form.current?.reset();
            router.refresh();
          } else {
            setError(result.error ?? "That did not work.");
          }
        });
      }}
    >
      {children}
      <div className={styles.formActions}>
        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Working…" : submitLabel}
        </button>
        {message ? (
          <span className={styles.sectionNote} role="status">
            {message}
          </span>
        ) : null}
        {error ? (
          <span className={styles.sectionNote} role="alert" style={{ color: "#b4451f" }}>
            {error}
          </span>
        ) : null}
      </div>
    </form>
  );
}

/** A single action button for publish, withdraw and similar. */
export function ActionButton({
  action,
  label,
  confirm,
  tone = "default",
}: {
  action: () => Promise<FormResult>;
  label: string;
  confirm?: string;
  tone?: "default" | "danger";
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  return (
    <span className={styles.pickerRow}>
      <button
        type="button"
        className={tone === "danger" ? styles.buttonQuiet : styles.pickerButton}
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          setMessage(null);
          setError(null);
          startTransition(async () => {
            const result: FormResult = await action().catch(() => ({
              ok: false,
              error: "Could not confirm the change. Refresh to check the project.",
            }));
            if (result.ok) {
              setMessage(result.message ?? "Done.");
              router.refresh();
            } else {
              setError(result.error ?? "That did not work.");
            }
          });
        }}
      >
        {pending ? "Working…" : label}
      </button>
      {message ? (
        <span className={styles.sectionNote} role="status">
          {message}
        </span>
      ) : null}
      {error ? (
        <span className={styles.sectionNote} role="alert" style={{ color: "#b4451f" }}>
          {error}
        </span>
      ) : null}
    </span>
  );
}
