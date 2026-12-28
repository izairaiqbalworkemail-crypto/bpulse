"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import styles from "@/app/admin/admin.module.css";

const statuses = ["open", "pipeline", "closed"] as const;

export function JobComposer() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [pod, setPod] = useState("Delivery");
  const [status, setStatus] = useState<(typeof statuses)[number]>("open");
  const [location, setLocation] = useState("Remote");
  const [band, setBand] = useState("");
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function submit() {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/careers/jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, pod, status, location, band, summary }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Job save failed.");
      }
      setMessage("Job posted.");
      setTitle("");
      setBand("");
      setSummary("");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Job save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={event => { event.preventDefault(); void submit(); }}>
      <h2 className={styles.sectionTitle}>Post a role</h2>
      <div className={styles.formGrid}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Role title</span>
          <input
            className={styles.input}
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Forward-Deployed Engineer"
            disabled={saving}
          />
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Pod</span>
          <input
            className={styles.input}
            required
            value={pod}
            onChange={(event) => setPod(event.target.value)}
            placeholder="Delivery"
            disabled={saving}
          />
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Status</span>
          <select
            className={styles.select}
            required
            value={status}
            onChange={(event) => setStatus(event.target.value as (typeof statuses)[number])}
            disabled={saving}
          >
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Location</span>
          <input
            className={styles.input}
            required
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Remote"
            disabled={saving}
          />
        </label>

        <label className={`${styles.field} ${styles.formGridFull}`}>
          <span className={styles.fieldLabel}>Band</span>
          <input
            className={styles.input}
            required
            value={band}
            onChange={(event) => setBand(event.target.value)}
            placeholder="$2,600–$3,600 / month"
            disabled={saving}
          />
        </label>

        <label className={`${styles.field} ${styles.formGridFull}`}>
          <span className={styles.fieldLabel}>What this role owns</span>
          <textarea
            className={styles.textarea}
            required
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
            placeholder="The work this person is hired to own, in one or two sentences."
            rows={3}
            disabled={saving}
          />
        </label>
      </div>

      <div className={styles.formActions}>
        <button type="submit" disabled={saving} className={styles.button}>
          {saving ? "Posting…" : "Post role"}
        </button>
        {message ? (
          <span className={styles.sectionNote} role="status" aria-live="polite">
            {message}
          </span>
        ) : null}
      </div>
    </form>
  );
}
